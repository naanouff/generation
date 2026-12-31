import type { Engine, ProjectLoadParams } from '@naanouff/w3dts-core';
import { sampleValleyHeight } from '../../mocup/blockout/valleyHeight';
import { raycastGroundHeight, type ScreenPoint } from '../../mocup/scene/valleyPick';
import { ValleyProject } from '../../mocup/ValleyProject';
import { openColony } from '../../game/step';
import { ambianceColony } from '../ambiance';
import type { SequenceFrame } from '../evaluate';
import { ACTOR_IDS, type ActorId, type Ambiance } from '../sequence';
import { cinematicSet, setGroundAt } from '../sets';
import { ACTOR_BODIES, createStageActor, driveStageActor, type StageActor } from './actors';
import { buildIslands } from './islandScene';
import { applyShotCamera, drawShotGuides, freeStudioCamera, readFreeCamera } from './shotCamera';

export type CameraMode = 'shot' | 'free';

/** La vallée sans partie, les îlots des autres décors et deux acteurs : la scène que filme une séquence. */
export class CinematicProject extends ValleyProject {
  private stageEngine: Engine | null = null;
  private readonly actors = new Map<ActorId, StageActor>();
  private readonly baseColony = openColony(1);
  private ambianceKey = '';

  protected override async initializeScene(params: ProjectLoadParams): Promise<void> {
    await super.initializeScene(params);
    this.stageEngine = params.engine as Engine;
    this.setCameraGuided(false);
    freeStudioCamera(this.stageEngine);
    const scene = this.scene!;
    await buildIslands({
      scene: scene.scene,
      world: scene.world,
      resourceManager: params.resourceManager,
      device: this.stageEngine.webGPUContext.device,
    });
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

  public showFrame(frame: SequenceFrame, options: { mode: CameraMode; playing: boolean; aspect: number }): void {
    if (!this.stageEngine || !this.scene) return;
    this.applyAmbiance(frame.shot.ambiance);
    if (options.mode === 'shot' && frame.camera) applyShotCamera(this.stageEngine, frame.camera);
    if (options.mode === 'free') drawShotGuides(frame.shot.camera, frame.shot.duration, frame.camera, options.aspect);
    const ground = this.groundOf(frame.shot.set);
    for (const id of ACTOR_IDS) {
      const actor = this.actors.get(id);
      if (actor) driveStageActor(this.scene.world, actor, frame.actors[id], ground, options.playing);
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
