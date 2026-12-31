import { Debug, type Engine, type ProjectLoadParams } from '@naanouff/w3dts-core';
import { vec4 } from 'gl-matrix';
import { VALLEY_WORLD_SIZE } from '../../mocup/blockout/valleyGraph';
import { sampleValleyHeight } from '../../mocup/blockout/valleyHeight';
import { cameraViewProjection, cameraWorldRay, projectWorldToScreen, raycastGroundHeight, type ScreenPoint } from '../../mocup/scene/valleyPick';
import { ValleyProject } from '../../mocup/ValleyProject';
import { openColony } from '../../game/step';
import { ambianceColony } from '../ambiance';
import type { SequenceFrame } from '../evaluate';
import { boxEdges, pickBox } from '../pickBox';
import { ACTOR_IDS, type ActorId, type Ambiance, type Sequence } from '../sequence';
import { cinematicSet, setGroundAt } from '../sets';
import { ACTOR_BODIES, createStageActor, driveStageActor, type StageActor } from './actors';
import { buildIslands } from './islandScene';
import { PropStage } from './propStage';
import { applyShotCamera, drawShotGuides, freeStudioCamera, readFreeCamera } from './shotCamera';

export type CameraMode = 'shot' | 'free';

export type FrameOptions = {
  mode: CameraMode;
  aspect: number;
  sets: Sequence['sets'];
  /** Le modèle à entourer. */
  outlined: string | null;
};

const OUTLINE_COLOR = vec4.fromValues(0.35, 0.8, 1, 1);

/** La vallée sans partie, les îlots des autres décors et deux acteurs : la scène que filme une séquence. */
export class CinematicProject extends ValleyProject {
  private stageEngine: Engine | null = null;
  private props: PropStage | null = null;
  private readonly actors = new Map<ActorId, StageActor>();
  private readonly baseColony = openColony(1);
  private ambianceKey = '';

  protected override async initializeScene(params: ProjectLoadParams): Promise<void> {
    await super.initializeScene(params);
    this.stageEngine = params.engine as Engine;
    this.setCameraGuided(false);
    freeStudioCamera(this.stageEngine);
    const scene = this.scene!;
    const context = {
      scene: scene.scene,
      world: scene.world,
      resourceManager: params.resourceManager,
      device: this.stageEngine.webGPUContext.device,
    };
    buildIslands(context);
    this.props = new PropStage(context, (setName, x, z) => this.groundOf(setName)(x, z));
    await this.props.sync({}, '');
    for (const id of ACTOR_IDS) {
      const entity = scene.inhabitantBodies.spawn(ACTOR_BODIES[id], { x: 0, z: 0, yaw: 0 });
      this.actors.set(id, createStageActor(scene.world, entity));
    }
  }

  public isReady(): boolean {
    return this.stageEngine !== null && this.actors.size === ACTOR_IDS.length;
  }

  /** Les clips que l’acteur sait jouer, pour l’inspecteur. */
  public actorClips(id: ActorId): readonly string[] {
    return this.actors.get(id)?.clips ?? [];
  }

  /** Prévient quand un modèle ajouté ne se charge pas. */
  public onPropFailure(listener: (message: string) => void): void {
    if (this.props) this.props.onFailure = listener;
  }

  public showFrame(frame: SequenceFrame, options: FrameOptions): void {
    if (!this.stageEngine || !this.scene) return;
    this.applyAmbiance(frame.shot.ambiance);
    if (options.mode === 'shot' && frame.camera) applyShotCamera(this.stageEngine, frame.camera);
    if (options.mode === 'free') drawShotGuides(frame.shot.camera, frame.shot.duration, frame.camera, options.aspect);
    void this.props?.sync(options.sets, frame.shot.id);
    if (options.outlined) this.outline(frame.shot.set, options.outlined);
    const ground = this.groundOf(frame.shot.set);
    for (const id of ACTOR_IDS) {
      const actor = this.actors.get(id);
      if (actor) driveStageActor(this.scene.world, actor, frame.actors[id], ground);
    }
  }

  public freeCamera(): ReturnType<typeof readFreeCamera> {
    return this.stageEngine ? readFreeCamera(this.stageEngine) : null;
  }

  /** Recentre la vue libre sur l’origine d’un décor. */
  public frameSet(name: string): void {
    const set = cinematicSet(name);
    if (!this.stageEngine || !set) return;
    const y = this.groundOf(name)(set.origin.x, set.origin.z);
    applyShotCamera(this.stageEngine, {
      eye: [set.origin.x + 12, y + 8, set.origin.z + 12],
      target: [set.origin.x, y + 1, set.origin.z],
      fov: 45,
      focus: 15,
    });
  }

  public groundUnder(canvas: HTMLCanvasElement, setName: string, click: ScreenPoint): { x: number; z: number } | null {
    if (!this.stageEngine) return null;
    return raycastGroundHeight(this.stageEngine, canvas, this.groundOf(setName), click);
  }

  /** Le modèle du décor sous le clic. */
  public propUnder(canvas: HTMLCanvasElement, setName: string, click: ScreenPoint): string | null {
    const ray = this.stageEngine && cameraWorldRay(this.stageEngine, canvas, click);
    return ray && this.props ? pickBox(ray, this.props.boxes(setName)) : null;
  }

  /** Où la base d’un modèle se trouve à l’écran : on le saisit par là, même en le prenant par le toit. */
  public propOnScreen(canvas: HTMLCanvasElement, setName: string, id: string): ScreenPoint | null {
    const viewProjection = this.stageEngine && cameraViewProjection(this.stageEngine);
    const box = this.boxOf(setName, id);
    if (!viewProjection || !box) return null;
    const [x, , z] = box.position;
    return projectWorldToScreen(viewProjection, [x, this.groundOf(setName)(x, z), z], canvas.clientWidth, canvas.clientHeight);
  }

  /** Le point du sol sous le clic, depuis l’origine du décor ; rien si le clic sort du décor. */
  public setPointUnder(canvas: HTMLCanvasElement, setName: string, click: ScreenPoint): { x: number; z: number } | null {
    const set = cinematicSet(setName);
    const point = this.groundUnder(canvas, setName, click);
    if (!set || !point) return null;
    const local = { x: point.x - set.origin.x, z: point.z - set.origin.z };
    const reach = (set.island?.size ?? VALLEY_WORLD_SIZE) / 2;
    return Math.max(Math.abs(local.x), Math.abs(local.z)) <= reach ? local : null;
  }

  private boxOf(setName: string, id: string) {
    for (const [known, box] of this.props?.boxes(setName) ?? []) if (known === id) return box;
    return null;
  }

  private outline(setName: string, id: string): void {
    const box = this.boxOf(setName, id);
    if (box) Debug.drawLineList(boxEdges(box), OUTLINE_COLOR);
  }

  private groundOf(setName: string): (x: number, z: number) => number {
    const set = cinematicSet(setName);
    const field = this.scene?.field;
    return (x, z) => (set ? setGroundAt(set, x, z) : null) ?? (field ? sampleValleyHeight(field, x, z) : 0);
  }

  /** Le ciel, la météo et la saison ne changent qu’à l’entrée d’un plan qui en demande d’autres. */
  private applyAmbiance(ambiance: Ambiance): void {
    const key = `${ambiance.hour}|${ambiance.weather}|${ambiance.season}`;
    if (key === this.ambianceKey) return;
    this.ambianceKey = key;
    this.followColony(ambianceColony(this.baseColony, ambiance));
    this.setWeather(ambiance.weather);
    this.setSkyHour(ambiance.hour);
    this.setCyclePaused(true);
  }
}
