import { Debug, ENGINE_SYSTEMS, TransformComponent, type Engine, type ProjectLoadParams, type RenderGraph, type Scene } from '@naanouff/w3dts-core';
import { GizmoOverlayPass } from '@naanouff/w3dts-editor';
import { quat, vec3, vec4 } from 'gl-matrix';
import { setBareSoil, setGrassFreeSpots, takeDirtyGrassChunks } from '../../mocup/blockout/groundWear';
import { uploadValleyPathMask } from '../../mocup/blockout/groundWearGpu';
import { prepareParticleEmitters } from '../../mocup/blockout/particleEmitters';
import { VALLEY_WORLD_SIZE } from '../../mocup/blockout/valleyGraph';
import { sampleValleyHeight } from '../../mocup/blockout/valleyHeight';
import { applyValleyWeather, settleValleyWeather, syncOptionalPasses } from '../../mocup/scene/valleyEnvironment';
import { cameraViewProjection, cameraWorldRay, projectWorldToScreen, raycastGroundHeight, type ScreenPoint } from '../../mocup/scene/valleyPick';
import { ValleyProject } from '../../mocup/ValleyProject';
import { openColony } from '../../game/step';
import { ambianceColony, fallPlace, fogLift, sunDirection } from '../ambiance';
import type { CameraPose, SequenceFrame } from '../evaluate';
import { focusOnPoint, frameSubject, type Place, type ShotSize, type Subject } from '../framing';
import { StageClock } from './stageClock';
import { colourFront, lookOf, NEUTRAL_LOOK } from '../look';
import { movedBy, type PropPatch } from '../compose';
import { boxEdges, hitBox, pickBox } from '../pickBox';
import { ACTOR_IDS, type ActorId, type Sequence, type SetProp, type Shot, type Vec3 } from '../sequence';
import { CINEMATIC_SETS, cinematicSet, setFootingAt, setGroundAt, setProps, type CinematicSet } from '../sets';
import { CAST } from '../../avatar/avatar';
import { faceWeights, GAZE_AHEAD } from '../../avatar/face';
import { speakOver } from '../../avatar/mouth';
import { installHairTails } from '../../mocup/blockout/hairTail';
import { bodyForms } from '../../avatar/stage/bodyForms';
import { GazeComponent, installGaze, type GazeAim } from '../../avatar/stage/gaze';
import { loadStageCharacters } from '../../avatar/stage/stageCharacters';
import { showFaceShapes } from '../../mocup/blockout/avatarFace';
import { wearOutfit } from '../../mocup/blockout/inhabitantOutfit';
import { ACTOR_BODIES, carriedEmber, createCastActor, driveStageActor, gathersEmber, hideOwnHead, isLay, playBody, playHelp, strideOf, type StageActor } from './actors';
import { dressOf, wearCostume } from './costumes';
import { LAYS, layShift } from './layPlay';
import { MoveGizmo, type GizmoListener } from './moveGizmo';
import { twinkle } from '../fireTrack';
import { lastStrike } from '../dust';
import { MODELS } from '../sets/kit';
import { stepsBehind } from '../footprints';
import { startGrounds } from './groundCrew';
import { addPicturePasses, applyAir, applyEmbers, applyPicture, type AirPlaces, type Picture } from './picture';
import { PropStage } from './propStage';
import { SetRoots, VALLEY_ROOT } from './setRoots';
import { SceneryStage, type EmberSpot } from './sceneryStage';
import { applyShotCamera, drawShotGuides, freeStudioCamera, readFreeCamera } from './shotCamera';

export type CameraMode = 'shot' | 'free';

export type FrameOptions = {
  mode: CameraMode;
  aspect: number;
  sets: Sequence['sets'];
  /** Les modèles masqués pour travailler, en `décor/identifiant`. */
  hidden: ReadonlySet<string>;
  /** Le modèle survolé dans l’arbre du décor. */
  hovered: string | null;
  /** Le modèle à entourer. */
  outlined: string | null;
  /** Le trident sur le modèle entouré. */
  gizmo: boolean;
  /** Montre l’image sans les réglages du plan, pour comparer. */
  raw: boolean;
  /** Les tenues usées au visage peint, à la place des gros plans : pour comparer. */
  paintedCostumes: boolean;
};

const OUTLINE_COLOR = vec4.fromValues(0.35, 0.8, 1, 1);
/** Hauteur du fichier d’un corps adulte, cheveux compris, avant l’échelle de son personnage. */
const ADULT_HEIGHT = 1.9;
/** À quelle distance de son axe un clic touche encore un acteur, en mètres. */
const ACTOR_REACH = 0.25;
/** Quatre tranches d’ombres, jusqu’à 220 m : les falaises d’un décor sont plus loin que tout ce que montre le jeu. */
const STAGE_CSM = { csmCascadeCount: 4, csmCascadeSplits: [22, 60, 120, 220] };
/** Sous un toit, rien ne tombe : la pluie et la neige attendent loin sous le sol. */
const OUT_OF_SIGHT = -1000;
const HOVER_COLOR = vec4.fromValues(1, 0.65, 0.2, 1);

function reachOf(set: CinematicSet): number {
  return (set.island?.size ?? VALLEY_WORLD_SIZE) / 2;
}

/** La vallée sans partie, les autres décors et deux acteurs : la scène que filme une séquence. */
export class CinematicProject extends ValleyProject {
  private stageEngine: Engine | null = null;
  /** Lancés avant le moteur : ils se calculent pendant que le reste se charge. */
  private readonly grounds = startGrounds(Object.values(CINEMATIC_SETS));
  private roots!: SetRoots;
  private props: PropStage | null = null;
  private scenery: SceneryStage | null = null;
  private gizmo: MoveGizmo | null = null;
  private readonly actors = new Map<ActorId, StageActor>();
  private readonly baseColony = openColony(1);
  private ambianceKey = '';
  private picture: Picture = { look: NEUTRAL_LOOK, mode: 'free', focus: 1, time: 0, front: 0, fire: 1, sun: [0, 1, 0] };
  /** Les braises des modèles posés dans le décor du plan, et les feux derrière les portes. */
  private hotSpots: readonly EmberSpot[] = [];
  private air: AirPlaces = { floor: 0 };
  private shownSet = '';
  private readonly drawn = new Set<() => void>();
  /** L’œil du plan, s’il filme : l’acteur qui s’y trouve n’y montre pas sa tête. */
  private shotEye: Vec3 | null = null;

  protected override valleyRoot({ scene, world }: ProjectLoadParams): Scene {
    this.roots = new SetRoots(scene, world);
    return this.roots.of(VALLEY_ROOT);
  }

  protected override async initializeScene(params: ProjectLoadParams): Promise<void> {
    await super.initializeScene(params);
    this.stageEngine = params.engine as Engine;
    this.setCameraGuided(false);
    Object.assign(this.stageEngine.renderer, STAGE_CSM);
    freeStudioCamera(this.stageEngine);
    const { world, field } = this.scene!;
    const context = {
      scene: params.scene,
      roots: this.roots,
      world,
      resourceManager: params.resourceManager,
      device: this.stageEngine.webGPUContext.device,
    };
    const ground = (setName: string, x: number, z: number): number => this.groundOf(setName)(x, z);
    const scenery = new SceneryStage(context, ground);
    await scenery.build(Object.values(CINEMATIC_SETS), this.grounds);
    await prepareParticleEmitters(params);
    this.scenery = scenery;
    this.props = new PropStage(context, ground);
    await this.props.sync({}, '', new Set());
    scenery.wet(Object.values(CINEMATIC_SETS), (name, around, reach) => this.props!.rained(name, around, reach));
    this.gizmo = new MoveGizmo(this.stageEngine, this.stageEngine.webGPUContext.canvas as HTMLCanvasElement);
    const spawn = await loadStageCharacters(context, field, context.resourceManager, context.device, Object.values(ACTOR_BODIES), { forms: bodyForms });
    for (const id of ACTOR_IDS) {
      const entity = spawn(ACTOR_BODIES[id], { x: 0, z: 0, yaw: 0 });
      await wearCostume(context, entity, id);
      world.addComponent(entity, new GazeComponent());
      this.actors.set(id, await createCastActor(context, entity, id));
    }
    this.stageEngine.scheduler.wrapSystem(ENGINE_SYSTEMS.animation, (animation) => (world, deltaTime, totalTime) => {
      animation(world, deltaTime, totalTime);
      const actors = [...this.actors.values()];
      for (const actor of actors) playBody(world, actor, (model) => this.props?.boxOfModel(this.shownSet, model) ?? null);
      for (const actor of actors) for (const partner of actors) if (partner !== actor) playHelp(world, actor, partner);
    });
    installGaze(this.stageEngine.scheduler);
    this.stageEngine.scheduler.wrapSystem(ENGINE_SYSTEMS.animation, (animation) => (world, deltaTime, totalTime) => {
      animation(world, deltaTime, totalTime);
      for (const actor of this.actors.values()) hideOwnHead(world, actor, this.shotEye);
      this.lightEmbers();
    });
    installHairTails(this.stageEngine.scheduler);
  }

  /** Le trident se dessine par-dessus l’image finie. */
  public override async configureRenderGraph(
    graph: RenderGraph,
    engine: Parameters<ValleyProject['configureRenderGraph']>[1],
    view: 'scene' | 'game'
  ): Promise<void> {
    await super.configureRenderGraph(graph, engine, view);
    if (view !== 'scene') return;
    addPicturePasses(graph);
    graph.addPass(GizmoOverlayPass.create(engine as Engine));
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

  public override update(deltaTime: number, totalTime: number): void {
    super.update(deltaTime, totalTime);
    this.roots?.settle();
    if (this.stageEngine) applyPicture(this.stageEngine, this.picture);
  }

  /** Après les gestes : la braise portée suit la main sans retard, même à la première image d’un plan. */
  private lightEmbers(): void {
    if (!this.stageEngine || !this.scenery || !this.scene) return;
    const { world } = this.scene;
    const carried = [...this.actors.values()].flatMap((actor) => carriedEmber(world, actor) ?? []);
    const spots = [...carried, ...this.hotSpots];
    const fire = twinkle(this.picture.fire, this.picture.time);
    this.scenery.glow(spots, fire, this.shotEye);
    applyEmbers(this.stageEngine, spots, { ...this.picture, fire });
    applyAir(this.stageEngine, this.air, this.picture);
  }

  public followGizmo(listener: GizmoListener): void {
    if (this.gizmo) this.gizmo.listener = listener;
  }

  /** La souris est sur le trident : ni la vue ni le choix d’un modèle ne doivent répondre. */
  public gizmoBusy(): boolean {
    return this.gizmo?.isBusy() ?? false;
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
    this.applyAmbiance(frame.shot);
    if (options.mode === 'shot' && frame.camera) applyShotCamera(this.stageEngine, frame.camera);
    void this.props?.sync(options.sets, frame.shot.id, options.hidden);
    this.shownSet = frame.shot.set;
    this.shotEye = options.mode === 'shot' ? (frame.camera?.eye ?? null) : null;
    this.layProps(frame);
    this.scenery?.tread(frame.shot.set, ACTOR_IDS.flatMap((id, seed) => stepsBehind(frame.shot.actors[id], frame.actors[id]?.distance ?? 0, seed)));
    this.scenery?.raiseDust(frame.shot.set, ACTOR_IDS.map((id) => {
      const [pose, actor] = [frame.actors[id], this.actors.get(id)];
      return pose && actor ? lastStrike(pose, strideOf(actor, pose)) : null;
    }));
    this.scenery?.live(frame.shot.set, frame.local);
    this.scenery?.watch(frame.shot.set, options.mode === 'shot' ? frame.camera : null, options.aspect);
    if (frame.camera) this.scenery?.thin(frame.shot.set, frame.camera.eye);
    const placed = setProps(options.sets, frame.shot.set);
    const gathering = ACTOR_IDS.some((id) => gathersEmber(frame.actors[id]?.gestures ?? []));
    this.hotSpots = [
      ...(this.scenery?.hotSpots(frame.shot.set, this.props?.boxes(frame.shot.set) ?? [], (id) => {
        const model = placed.find((prop) => prop.id === id)?.model;
        return gathering && model === MODELS.emberBasket ? undefined : model;
      }) ?? []),
      ...(this.scenery?.doorways(frame.shot.set, frame.shot.id) ?? []),
    ];
    this.air = this.scenery?.air(frame.shot.set, frame.camera?.eye ?? [0, 0, 0]) ?? { floor: 0 };
    if (options.outlined) this.outline(frame.shot.set, options.outlined, OUTLINE_COLOR);
    if (options.hovered && options.hovered !== options.outlined) this.outline(frame.shot.set, options.hovered, HOVER_COLOR);
    const handled = options.outlined && options.gizmo ? this.props?.entityOf(frame.shot.set, options.outlined) : null;
    this.gizmo?.attach(handled ?? null);
    this.setCameraOrbitLocked(this.gizmoBusy());
    const footing = this.footingOf(frame.shot.set);
    for (const id of ACTOR_IDS) {
      const actor = this.actors.get(id);
      if (!actor) continue;
      actor.worn = CINEMATIC_SETS[frame.shot.set]?.scenery?.wornWay ?? false;
      driveStageActor(this.scene.world, actor, frame.actors[id], footing);
      this.playFace(frame, id, options.paintedCostumes);
    }
    const camera = frame.camera && { ...frame.camera, focus: this.focusOf(frame, frame.camera) };
    const look = options.raw ? NEUTRAL_LOOK : lookOf(frame.shot);
    this.picture = {
      look,
      mode: options.mode,
      focus: camera?.focus ?? 1,
      time: frame.local,
      front: colourFront(look, frame.local),
      fire: frame.fire,
      sun: sunDirection(frame.shot.ambiance.hour),
    };
    if (options.mode === 'free') drawShotGuides(frame.shot.camera, frame.shot.duration, camera, options.aspect);
  }

  /** Ce qu’un acteur pose au sol descend avec ses mains, jusqu’à la place que lui donne la séquence. */
  private layProps(frame: SequenceFrame): void {
    const laying = ACTOR_IDS.flatMap((id) => {
      const actor = frame.actors[id];
      return actor?.gestures.flatMap(({ clip, walking, time }) => (isLay(clip) && !walking ? LAYS[clip].map((lay) => ({ lay, time, actor })) : [])) ?? [];
    });
    this.props?.shift(frame.shot.set, (prop) => {
      const found = laying.find(({ lay }) => lay.model === prop.model);
      return found && layShift(found.lay, found.time, prop, found.actor);
    });
  }

  /** L’expression se pose tout de suite ; le regard attend que le corps ait pris son geste. */
  private playFace(frame: SequenceFrame, id: ActorId, painted: boolean): void {
    const { world } = this.scene!;
    const { entity } = this.actors.get(id)!;
    const face = frame.faces[id];
    const member = CAST.get(id)!;
    const outfit = frame.shot.outfits?.[id] ?? member.outfit;
    wearOutfit(world, entity, dressOf({ body: member.body, outfit }, painted, frame.shot.ambiance.season));
    const { spoken } = frame;
    const weights = faceWeights(face);
    showFaceShapes(world, entity, spoken?.actor === id ? speakOver(weights, spoken.mouth) : weights, GAZE_AHEAD);
    const gaze = world.getComponent(entity, GazeComponent)!;
    gaze.eyesPlay = !painted;
    gaze.aims = frame.actors[id] ? face.looks.map(({ gaze: target, point, weight }): GazeAim => {
      if (target === 'camera') return { at: frame.camera?.eye ?? null, weight };
      if (target === 'point') return { at: point ?? null, weight };
      const partner = target === 'partner' ? ACTOR_IDS.find((other) => other !== id && frame.actors[other]) : undefined;
      return { at: partner ? { face: this.actors.get(partner)!.entity } : null, weight };
    }) : [];
  }

  /** La distance nette du plan : celle des clés, ou celle de l’acteur suivi s’il est dans le plan. */
  public focusOf(frame: SequenceFrame, camera: CameraPose): number {
    const { focusOn } = lookOf(frame.shot);
    const subject = focusOn === 'keys' ? null : this.subject(frame, focusOn);
    return subject ? this.focusOnSubject(camera, subject) : camera.focus;
  }

  /** Un acteur du plan, là où la séquence le veut : l’image à l’écran peut avoir un temps de retard. */
  private subject(frame: SequenceFrame, id: ActorId): Subject | null {
    const pose = frame.actors[id];
    const actor = this.actors.get(id);
    if (!pose || !actor) return null;
    const scale = this.scene?.world.getComponent(actor.entity, TransformComponent)?.scale[1] || 1;
    return { feet: [pose.x, this.footingOf(frame.shot.set)(pose.x, pose.z), pose.z], height: ADULT_HEIGHT * scale };
  }

  /** Sur le visage : c’est lui qu’on regarde. */
  private focusOnSubject(camera: CameraPose, { feet, height }: Subject): number {
    return focusOnPoint(camera, [feet[0], feet[1] + height * 0.9, feet[2]]);
  }

  public frameActor(frame: SequenceFrame, camera: CameraPose, id: ActorId, options: { size: ShotSize; place: Place; aspect: number }): CameraPose | null {
    const subject = this.subject(frame, id);
    return subject && frameSubject(camera, subject, { ...options, ground: this.groundOf(frame.shot.set) });
  }

  /** Ce qui est sous le clic, acteur, modèle ou sol : le point sur lequel faire la mise au point. */
  public pointUnder(canvas: HTMLCanvasElement, frame: SequenceFrame, click: ScreenPoint): Vec3 | null {
    const ray = this.stageEngine && cameraWorldRay(this.stageEngine, canvas, click);
    if (!ray) return null;
    const at = (distance: number): Vec3 => [0, 1, 2].map((axis) => ray.origin[axis]! + ray.dir[axis]! * distance) as unknown as Vec3;
    const hits: number[] = [];
    for (const id of ACTOR_IDS) {
      const subject = this.subject(frame, id);
      if (!subject) continue;
      const [x, y, z] = subject.feet;
      const flat = ray.dir[0] ** 2 + ray.dir[2] ** 2;
      const along = flat > 0 ? ((x - ray.origin[0]) * ray.dir[0] + (z - ray.origin[2]) * ray.dir[2]) / flat : -1;
      const near = at(along);
      if (along > 0 && Math.hypot(near[0] - x, near[2] - z) < ACTOR_REACH && near[1] > y && near[1] < y + subject.height) hits.push(along);
    }
    const setName = frame.shot.set;
    const prop = this.props && hitBox(ray, this.props.boxes(setName));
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
    for (const [known, box] of this.props?.boxes(setName) ?? []) if (known === id) return box;
    return null;
  }

  private outline(setName: string, id: string, color: vec4): void {
    const box = this.boxOf(setName, id);
    if (box) Debug.drawLineList(boxEdges(box), color);
  }

  private groundOf(setName: string): (x: number, z: number) => number {
    const set = cinematicSet(setName);
    const field = this.scene?.field;
    return (x, z) => (set ? setGroundAt(set, x, z) : null) ?? (field ? sampleValleyHeight(field, x, z) : 0);
  }

  private footingOf(setName: string): (x: number, z: number) => number {
    const set = cinematicSet(setName);
    const ground = this.groundOf(setName);
    return (x, z) => (set ? setFootingAt(set, x, z) : null) ?? ground(x, z);
  }

  /** Le ciel, la météo et la saison ne changent qu’à l’entrée d’un plan qui en demande d’autres. */
  private applyAmbiance({ id, ambiance, set: setName, camera }: Shot): void {
    const key = `${ambiance.hour}|${ambiance.weather}|${ambiance.season}|${setName}|${id}`;
    if (key === this.ambianceKey) return;
    this.ambianceKey = key;
    // La saison et la météo changent la vallée : elle se cache après.
    this.roots.show([VALLEY_ROOT]);
    this.followColony(ambianceColony(this.baseColony, ambiance));
    this.setWeather(ambiance.weather);
    // Un plan coupe : son temps est là dès la première image, sans fondu.
    settleValleyWeather(this.env);
    this.setSkyHour(ambiance.hour);
    this.setCyclePaused(true);
    const set = cinematicSet(setName);
    const ground = { x: 0, y: this.groundOf(setName)(0, 0), z: 0 };
    applyValleyWeather(this.env, fogLift(camera, ground.y));
    syncOptionalPasses(this.env, false);
    // La pluie et la neige tombent là où la scène se joue, même si la colonie du studio est en pause.
    this.env.weatherPrecip?.moveTo(set?.sheltered ? { ...ground, y: OUT_OF_SIGHT } : fallPlace(camera, ground));
    this.env.weatherPrecip?.setPaused(false);
    this.scenery?.setRain(ambiance.weather === 'rain' || ambiance.weather === 'rainstorm');
    if (set?.sun) this.aimSun(set.sun);
    this.clearGrass(set?.clearings?.filter((spot) => spot.shot === id) ?? []);
    this.roots.show(set?.island ? [setName] : [setName, VALLEY_ROOT]);
  }

  /** En pause, le jeu ne repeint plus son sol et ne replante plus son herbe : le studio le fait à l’entrée du plan. */
  private clearGrass(clearings: NonNullable<CinematicSet['clearings']>): void {
    setGrassFreeSpots(clearings);
    setBareSoil(clearings.filter((spot) => spot.bare));
    if (this.env.resourceManager && this.stageEngine) uploadValleyPathMask(this.env.resourceManager, this.stageEngine.webGPUContext.device);
    const chunks = takeDirtyGrassChunks();
    if (chunks.length === 0) return;
    this.grassLod?.syncWear(chunks);
    this.scene?.meadowScatter?.syncWear();
  }

  private aimSun({ pitchDeg, yawDeg, color, intensity }: NonNullable<CinematicSet['sun']>): void {
    const sun = this.env.sunEntity === null ? null : this.scene?.world.getComponent(this.env.sunEntity, TransformComponent);
    if (!sun || !this.env.sunLight || !this.stageEngine) return;
    vec3.set(this.env.sunLight.color, ...color);
    this.env.sunLight.intensity = intensity;
    quat.fromEuler(sun.rotation, pitchDeg, yawDeg, 0);
    sun.updateLocalTransform();
    this.refreshFrameLightFromScene(this.stageEngine);
  }
}
