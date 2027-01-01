import { Debug, type Engine, type ProjectLoadParams, type RenderGraph } from '@naanouff/w3dts-core';
import { GizmoOverlayPass } from '@naanouff/w3dts-editor';
import { vec4 } from 'gl-matrix';
import { VALLEY_WORLD_SIZE } from '../../mocup/blockout/valleyGraph';
import { cameraViewProjection, cameraWorldRay, projectWorldToScreen, raycastGroundHeight, type ScreenPoint } from '../../mocup/scene/valleyPick';
import { ValleyProject } from '../../mocup/ValleyProject';
import type { CameraPose, SequenceFrame } from '../evaluate';
import { frameSubject, type Place, type ShotSize } from '../framing';
import { movedBy, type PropPatch } from '../compose';
import { boxEdges, hitBox, pickBox } from '../pickBox';
import { ACTOR_IDS, type ActorId, type SetProp, type Vec3 } from '../sequence';
import { CINEMATIC_SETS, cinematicSet, type CinematicSet } from '../sets';
import { CinematicStage, type StageOptions } from './CinematicStage';
import { startGrounds } from './groundCrew';
import { MoveGizmo, type GizmoListener } from './moveGizmo';
import { applyShotCamera, freeStudioCamera, readFreeCamera } from './shotCamera';
import { drawShotGuides } from './shotGuides';
import { StageClock } from './stageClock';

export type { CameraMode } from './CinematicStage';

export type FrameOptions = StageOptions & {
  /** Le modèle survolé dans l’arbre du décor. */
  hovered: string | null;
  /** Le modèle à entourer. */
  outlined: string | null;
  /** Le trident sur le modèle entouré. */
  gizmo: boolean;
};

const OUTLINE_COLOR = vec4.fromValues(0.35, 0.8, 1, 1);
/** À quelle distance de son axe un clic touche encore un acteur, en mètres. */
const ACTOR_REACH = 0.25;
const HOVER_COLOR = vec4.fromValues(1, 0.65, 0.2, 1);

function reachOf(set: CinematicSet): number {
  return (set.island?.size ?? VALLEY_WORLD_SIZE) / 2;
}

/** La vallée sans partie, avec la scène d’une séquence, et de quoi la régler à la souris. */
export class CinematicProject extends ValleyProject {
  private stageEngine: Engine | null = null;
  /** Lancés avant le moteur : ils se calculent pendant que le reste se charge. */
  private readonly setGrounds = startGrounds(Object.values(CINEMATIC_SETS));
  private stage: CinematicStage | null = null;
  private gizmo: MoveGizmo | null = null;
  private readonly drawn = new Set<() => void>();

  protected override async initializeScene(params: ProjectLoadParams): Promise<void> {
    await super.initializeScene(params);
    this.stageEngine = params.engine as Engine;
    freeStudioCamera(this.stageEngine);
    this.gizmo = new MoveGizmo(this.stageEngine, this.stageEngine.webGPUContext.canvas as HTMLCanvasElement);
  }

  /** Le trident se dessine par-dessus l’image finie. */
  public override async configureRenderGraph(
    graph: RenderGraph,
    engine: Parameters<ValleyProject['configureRenderGraph']>[1],
    view: 'scene' | 'game'
  ): Promise<void> {
    await super.configureRenderGraph(graph, engine, view);
    if (view !== 'scene') return;
    graph.addPass(GizmoOverlayPass.create(engine as Engine));
  }

  /** À appeler une fois le moteur lancé. */
  public async mountStage(): Promise<void> {
    this.stage = await CinematicStage.mount(this, this.setGrounds);
  }

  public afterFrameSubmit(): void {
    for (const listener of [...this.drawn]) listener();
  }

  /** Prévient à chaque image dessinée, tant que le canvas peut encore se copier. */
  public readonly onDrawn = (listener: () => void): (() => void) => {
    this.drawn.add(listener);
    return () => this.drawn.delete(listener);
  };

  public canvas(): HTMLCanvasElement | null {
    return (this.stageEngine?.webGPUContext.canvas as HTMLCanvasElement | undefined) ?? null;
  }

  /** Pour filmer : le moteur avance à la demande, à la taille voulue, jusqu’à ce qu’on le rende. */
  public takeClock(size: { width: number; height: number }): StageClock {
    return new StageClock(this.stageEngine!, this.onDrawn, size);
  }

  public followGizmo(listener: GizmoListener): void {
    if (this.gizmo) this.gizmo.listener = listener;
  }

  /** La souris est sur le trident : ni la vue ni le choix d’un modèle ne doivent répondre. */
  public gizmoBusy(): boolean {
    return this.gizmo?.isBusy() ?? false;
  }

  public isReady(): boolean {
    return this.stage !== null;
  }

  /** Les clips que l’acteur sait jouer, pour l’inspecteur. */
  public actorClips(id: ActorId): readonly string[] {
    return this.stage?.actorClips(id) ?? [];
  }

  /** Prévient quand un modèle ajouté ne se charge pas. */
  public onPropFailure(listener: (message: string) => void): void {
    if (this.stage) this.stage.props.onFailure = listener;
  }

  public showFrame(frame: SequenceFrame, options: FrameOptions): void {
    if (!this.stage) return;
    const camera = this.stage.showFrame(frame, options);
    const { set, duration, camera: keys } = frame.shot;
    if (options.outlined) this.outline(set, options.outlined, OUTLINE_COLOR);
    if (options.hovered && options.hovered !== options.outlined) this.outline(set, options.hovered, HOVER_COLOR);
    const handled = options.outlined && options.gizmo ? this.stage.props.entityOf(set, options.outlined) : null;
    this.gizmo?.attach(handled);
    this.setCameraOrbitLocked(this.gizmoBusy());
    if (options.mode === 'free') drawShotGuides(keys, duration, camera, options.aspect);
  }

  public focusOf(frame: SequenceFrame, camera: CameraPose): number {
    return this.stage?.focusOf(frame, camera) ?? camera.focus;
  }

  public frameActor(frame: SequenceFrame, camera: CameraPose, id: ActorId, options: { size: ShotSize; place: Place; aspect: number }): CameraPose | null {
    const subject = this.stage?.subject(frame, id);
    if (!subject) return null;
    return frameSubject(camera, subject, { ...options, ground: this.groundOf(frame.shot.set) });
  }

  /** Ce qui est sous le clic, acteur, modèle ou sol : le point sur lequel faire la mise au point. */
  public pointUnder(canvas: HTMLCanvasElement, frame: SequenceFrame, click: ScreenPoint): Vec3 | null {
    const ray = this.stageEngine && cameraWorldRay(this.stageEngine, canvas, click);
    if (!ray) return null;
    const at = (distance: number): Vec3 => [0, 1, 2].map((axis) => ray.origin[axis]! + ray.dir[axis]! * distance) as unknown as Vec3;
    const hits: number[] = [];
    for (const id of ACTOR_IDS) {
      const subject = this.stage?.subject(frame, id);
      if (!subject) continue;
      const [x, y, z] = subject.feet;
      const flat = ray.dir[0] ** 2 + ray.dir[2] ** 2;
      const along = flat > 0 ? ((x - ray.origin[0]) * ray.dir[0] + (z - ray.origin[2]) * ray.dir[2]) / flat : -1;
      const near = at(along);
      if (along > 0 && Math.hypot(near[0] - x, near[2] - z) < ACTOR_REACH && near[1] > y && near[1] < y + subject.height) hits.push(along);
    }
    const setName = frame.shot.set;
    const prop = this.stage && hitBox(ray, this.stage.props.boxes(setName));
    if (prop) hits.push(prop.distance);
    const ground = this.groundUnder(canvas, setName, click);
    if (ground) hits.push(Math.hypot(ground.x - ray.origin[0], ground.z - ray.origin[2]) / Math.max(1e-3, Math.hypot(ray.dir[0], ray.dir[2])));
    return hits.length > 0 ? at(Math.min(...hits)) : null;
  }

  public freeCamera(): ReturnType<typeof readFreeCamera> {
    return this.stageEngine ? readFreeCamera(this.stageEngine) : null;
  }

  /** Recentre la vue libre sur un décor. */
  public frameSet(name: string): void {
    if (!this.stageEngine || !cinematicSet(name)) return;
    const y = this.groundOf(name)(0, 0);
    applyShotCamera(this.stageEngine, {
      eye: [12, y + 8, 12],
      target: [0, y + 1, 0],
      fov: 45,
      focus: 15,
    });
  }

  /** Rapproche la vue libre d’un modèle, à une distance qui suit sa taille. */
  public frameProp(setName: string, id: string): void {
    const box = this.boxOf(setName, id);
    if (!this.stageEngine || !box) return;
    const [x, y, z] = box.position;
    const size = Math.hypot(...box.max.map((high, axis) => high - box.min[axis]!)) * box.scale;
    const middle = y + ((box.min[1] + box.max[1]) / 2) * box.scale;
    const away = Math.max(1, size);
    applyShotCamera(this.stageEngine, {
      eye: [x + away, middle + away * 0.7, z + away],
      target: [x, middle, z],
      fov: 45,
      focus: away * 1.6,
    });
  }

  public groundUnder(canvas: HTMLCanvasElement, setName: string, click: ScreenPoint): { x: number; z: number } | null {
    if (!this.stageEngine) return null;
    return raycastGroundHeight(this.stageEngine, canvas, this.groundOf(setName), click);
  }

  /** Le modèle du décor sous le clic. */
  public propUnder(canvas: HTMLCanvasElement, setName: string, click: ScreenPoint): string | null {
    const ray = this.stageEngine && cameraWorldRay(this.stageEngine, canvas, click);
    return ray && this.stage ? pickBox(ray, this.stage.props.boxes(setName)) : null;
  }

  /** Où la base d’un modèle se trouve à l’écran : on le saisit par là, même en le prenant par le toit. */
  public propOnScreen(canvas: HTMLCanvasElement, setName: string, id: string): ScreenPoint | null {
    const viewProjection = this.stageEngine && cameraViewProjection(this.stageEngine);
    const box = this.boxOf(setName, id);
    if (!viewProjection || !box) return null;
    const [x, , z] = box.position;
    return projectWorldToScreen(viewProjection, [x, this.groundOf(setName)(x, z), z], canvas.clientWidth, canvas.clientHeight);
  }

  /** Le point du sol sous le clic ; rien si le clic sort du décor. */
  public setPointUnder(canvas: HTMLCanvasElement, setName: string, click: ScreenPoint): { x: number; z: number } | null {
    const set = cinematicSet(setName);
    const point = this.groundUnder(canvas, setName, click);
    if (!set || !point) return null;
    return Math.max(Math.abs(point.x), Math.abs(point.z)) <= reachOf(set) ? point : null;
  }

  /** Où va un modèle qu’on tire de `delta` mètres depuis sa place `prop`. */
  public movedProp(setName: string, prop: SetProp, delta: Vec3, follow: boolean): PropPatch {
    const set = cinematicSet(setName)!;
    return movedBy(prop, delta, { ground: this.groundOf(setName), reach: reachOf(set), follow });
  }

  private boxOf(setName: string, id: string) {
    for (const [known, box] of this.stage?.props.boxes(setName) ?? []) if (known === id) return box;
    return null;
  }

  private outline(setName: string, id: string, color: vec4): void {
    const box = this.boxOf(setName, id);
    if (box) Debug.drawLineList(boxEdges(box), color);
  }

  private groundOf(setName: string): (x: number, z: number) => number {
    return this.stage?.groundOf(setName) ?? (() => 0);
  }
}
