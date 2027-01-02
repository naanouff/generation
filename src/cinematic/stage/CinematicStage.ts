import { ENGINE_SYSTEMS, Scene, TransformComponent, type Engine, type World } from '@naanouff/w3dts-core';
import { mat4, quat, vec3 } from 'gl-matrix';
import { setBareSoil, setGrassFreeSpots, takeDirtyGrassChunks } from '../../mocup/blockout/groundWear';
import { uploadValleyPathMask } from '../../mocup/blockout/groundWearGpu';
import { keepModelsSince } from '../../mocup/blockout/modelPrefetch';
import { prepareParticleEmitters } from '../../mocup/blockout/particleEmitters';
import { CAMP } from '../../mocup/layout';
import { sampleValleyHeight, type ValleyHeightfield } from '../../mocup/blockout/valleyHeight';
import { grainsAt } from '../../impacts/grains';
import { spawnGrainPool, type GrainPool } from '../../mocup/scene/grainPool';
import { applyValleyShadowCascades } from '../../mocup/renderGraph';
import { applyValleyWeather, settleValleyWeather, syncOptionalPasses, type ValleyEnvironment } from '../../mocup/scene/valleyEnvironment';
import type { ValleySceneHandles } from '../../mocup/scene/valleyWorldBuilder';
import type { ValleyGuest, ValleyProject } from '../../mocup/ValleyProject';
import { openColony } from '../../game/step';
import { ambianceColony, fallPlace, fogLift, sunDirection } from '../ambiance';
import type { CameraPose, SequenceFrame } from '../evaluate';
import { focusOnPoint, type Subject } from '../framing';
import { colourFront, lookOf, NEUTRAL_LOOK } from '../look';
import { ACTOR_IDS, type ActorId, type Sequence, type Shot, type Vec3 } from '../sequence';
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
import { twinkle } from '../fireTrack';
import { lastStrike } from '../dust';
import { MODELS } from '../sets/kit';
import { stepsBehind } from '../footprints';
import { startGrounds, type Grounds } from './groundCrew';
import { applyAir, applyEmbers, applyPicture, swapPicturePasses, type AirPlaces, type Picture } from './picture';
import { PropStage } from './propStage';
import { SetRoots, VALLEY_ROOT } from './setRoots';
import { SceneryStage, type EmberSpot } from './sceneryStage';
import { applyShotCamera, freeShotCamera } from './shotCamera';
import { burstsOf, MOST_GRAINS } from './shotBursts';
import { StageLedger } from './stageLedger';

export type CameraMode = 'shot' | 'free';

export type StageOptions = {
  mode: CameraMode;
  aspect: number;
  sets: Sequence['sets'];
  /** Les modèles masqués pour travailler, en `décor/identifiant`. */
  hidden: ReadonlySet<string>;
  /** Montre l’image sans les réglages du plan, pour comparer. */
  raw: boolean;
  /** Les tenues usées au visage peint, à la place des gros plans : pour comparer. */
  paintedCostumes: boolean;
};

/** Hauteur du fichier d’un corps adulte, cheveux compris, avant l’échelle de son personnage. */
const ADULT_HEIGHT = 1.9;
/** Quatre tranches d’ombres, jusqu’à 220 m : les falaises d’un décor sont plus loin que tout ce que montre le jeu. */
const STAGE_CSM = { csmCascadeCount: 4, csmCascadeSplits: [22, 60, 120, 220] };
/** Sous un toit, rien ne tombe : la pluie et la neige attendent loin sous le sol. */
const OUT_OF_SIGHT = -1000;

/** Les décors et les deux acteurs d’une séquence, montés dans la vallée du jeu le temps de la jouer. */
export class CinematicStage implements ValleyGuest {
  public readonly props: PropStage;
  private readonly scenery: SceneryStage;
  private readonly actors = new Map<ActorId, StageActor>();
  private readonly baseColony = openColony(1);
  private ambianceKey = '';
  private picture: Picture = { look: NEUTRAL_LOOK, mode: 'free', focus: 1, time: 0, front: 0, fire: 1, sun: [0, 1, 0] };
  /** Les braises des modèles posés dans le décor du plan, et les feux derrière les portes. */
  private hotSpots: readonly EmberSpot[] = [];
  private air: AirPlaces = { floor: 0 };
  private shownSet = '';
  private grains!: GrainPool;
  /** La caméra du plan, si elle filme. */
  private shotCamera: CameraPose | null = null;
  /** L’œil du plan, s’il filme : l’acteur qui s’y trouve n’y montre pas sa tête. */
  private shotEye: Vec3 | null = null;
  private readonly engine: Engine;
  private readonly world: World;
  private readonly env: ValleyEnvironment;
  private readonly handles: ValleySceneHandles;
  private readonly field: ValleyHeightfield;
  private readonly ledger: StageLedger;
  /** Tout ce que la scène ajoute pend à ce nœud : il suffit de le retirer. */
  private readonly root: Scene;
  private readonly roots: SetRoots;
  /** De quoi défaire, dans l’ordre inverse du montage. */
  private readonly undo: (() => void)[] = [];

  /** Tient tant qu’une scène est montée. */
  private static leaving: Promise<void> | null = null;
  private onGone: () => void = () => undefined;

  private constructor(private readonly valley: ValleyProject) {
    const { engine, env, handles } = valley.grounds();
    this.engine = engine;
    this.env = env;
    this.handles = handles;
    this.world = handles.world;
    this.field = handles.field;
    this.ledger = new StageLedger(engine.resourceManager, engine.webGPUContext.device);
    this.root = new Scene(this.world);
    engine.scene.add(this.root);
    this.roots = new SetRoots(this.root, this.world);
    this.roots.adopt(VALLEY_ROOT, handles.scene);
    const ground = (setName: string, x: number, z: number): number => this.groundOf(setName)(x, z);
    this.scenery = new SceneryStage(this.context(), ground);
    this.props = new PropStage(this.context(), ground);
  }

  /** `grounds` : les sols des décors, s’ils se calculent déjà. `skip` : le joueur n’attend plus la scène, elle s’en va sans toucher à sa partie. */
  public static async mount(valley: ValleyProject, grounds: Grounds = startGrounds(Object.values(CINEMATIC_SETS)), skip?: AbortSignal): Promise<CinematicStage> {
    // Deux scènes partageraient leurs matières : la suivante attend que la précédente ait tout rendu.
    while (CinematicStage.leaving) await CinematicStage.leaving;
    skip?.throwIfAborted();
    const stage = new CinematicStage(valley);
    let free = (): void => undefined;
    CinematicStage.leaving = new Promise((resolve) => (free = resolve));
    stage.onGone = () => {
      CinematicStage.leaving = null;
      free();
    };
    let building = true;
    // Ce qui finit de charger après coup se cache aussi, jusqu’au démontage.
    const vanish = (): void => {
      if (!building) return;
      stage.roots.vanish();
      requestAnimationFrame(vanish);
    };
    skip?.addEventListener('abort', vanish, { once: true });
    try {
      await stage.build(grounds, skip);
      building = false;
    } catch (error) {
      // Un modèle illisible ne laisse pas la vallée à moitié montée.
      await stage.unmount();
      building = false;
      throw error;
    }
    return stage;
  }

  private context() {
    const { roots, world } = this;
    return { scene: this.root, roots, world, resourceManager: this.ledger.resourceManager, device: this.ledger.device };
  }

  private async build(grounds: Grounds, skip?: AbortSignal): Promise<void> {
    const { engine, valley, world, scenery } = this;
    const context = this.context();
    const sets = Object.values(CINEMATIC_SETS);
    this.undo.push(keepModelsSince());
    await scenery.build(sets, grounds, skip);
    await this.props.sync({}, '', new Set());
    scenery.wet(sets, (name, around, reach) => this.props.rained(name, around, reach));
    const spawn = await loadStageCharacters(context, this.field, context.resourceManager, context.device, Object.values(ACTOR_BODIES), { forms: bodyForms });
    for (const id of ACTOR_IDS) {
      const entity = spawn(ACTOR_BODIES[id], { x: 0, z: 0, yaw: 0 });
      await wearCostume(context, entity, id);
      world.addComponent(entity, new GazeComponent());
      this.actors.set(id, await createCastActor(context, entity, id));
    }
    this.grains = spawnGrainPool(context, 'CinematicGrains', MOST_GRAINS);
    await prepareParticleEmitters(valley.grounds().params);
    skip?.throwIfAborted();
    // À partir d’ici, tout se fait d’un trait : la scène prend la vallée, ou n’y a rien touché.
    this.undo.push(
      engine.scheduler.wrapSystem(ENGINE_SYSTEMS.animation, (animation) => (world, deltaTime, totalTime) => {
        animation(world, deltaTime, totalTime);
        const actors = [...this.actors.values()];
        for (const actor of actors) playBody(world, actor, (model) => this.props.boxOfModel(this.shownSet, model) ?? null);
        for (const actor of actors) for (const partner of actors) if (partner !== actor) playHelp(world, actor, partner);
      }),
      installGaze(engine.scheduler),
      engine.scheduler.wrapSystem(ENGINE_SYSTEMS.animation, (animation) => (world, deltaTime, totalTime) => {
        animation(world, deltaTime, totalTime);
        for (const actor of this.actors.values()) hideOwnHead(world, actor, this.shotEye);
        this.lightEmbers();
        this.throwGrains();
      }),
      installHairTails(engine.scheduler)
    );
    const { weather } = this.env.settings;
    const { hour } = this.env.clock;
    this.undo.push(() => {
      valley.setWeather(weather);
      // Sans fondu : le joueur retrouve son temps, pas celui du plan interrompu.
      settleValleyWeather(this.env);
      // Un temps déjà posé ne se réapplique pas de lui-même : la neige du plan tomberait sur la partie.
      applyValleyWeather(this.env);
      valley.setSkyHour(hour);
    });
    valley.setCameraGuided(false);
    this.undo.push(() => valley.setCameraGuided(true), freeShotCamera(engine), () => applyValleyShadowCascades(engine.renderer));
    Object.assign(engine.renderer, STAGE_CSM);
    this.undo.push(swapPicturePasses(engine), () => this.giveBack());
    valley.receive(this);
  }

  public update(): void {
    this.roots.settle();
    applyPicture(this.engine, this.picture);
  }

  /** Rend la vallée au jeu, telle qu’elle était. La partie qui suit repose son ciel, sa saison et son temps d’elle-même. */
  public async unmount(): Promise<void> {
    try {
      for (const step of this.undo.splice(0).reverse()) step();
      this.ledger.clear(this.world, this.root);
      // Le moteur a encore en main l’image qu’il prépare : la carte se libère deux images plus tard.
      await nextFrame();
      await nextFrame();
      await this.engine.webGPUContext.device.queue.onSubmittedWorkDone();
      this.ledger.release();
    } finally {
      this.onGone();
    }
  }

  private giveBack(): void {
    const { valley, env } = this;
    valley.receive(null);
    this.roots.show([VALLEY_ROOT]);
    this.clearGrass([]);
    const { x, z } = CAMP.fire;
    env.weatherPrecip?.moveTo({ x, y: sampleValleyHeight(this.field, x, z), z });
    valley.setCyclePaused(false);
  }

  /** Les clips que l’acteur sait jouer. */
  public actorClips(id: ActorId): readonly string[] {
    return this.actors.get(id)?.clips ?? [];
  }

  /** Après les gestes : la braise portée suit la main sans retard, même à la première image d’un plan. */
  private lightEmbers(): void {
    const { world } = this;
    const carried = [...this.actors.values()].flatMap((actor) => carriedEmber(world, actor) ?? []);
    const spots = [...carried, ...this.hotSpots];
    const fire = twinkle(this.picture.fire, this.picture.time);
    this.scenery.glow(spots, fire, this.shotEye);
    applyEmbers(this.engine, spots, { ...this.picture, fire });
    applyAir(this.engine, this.air, this.picture);
  }

  /** Éclats, cendres et étincelles, lus dans le temps du plan : en pause ou en reculant, l’image reste juste. */
  private throwGrains(): void {
    const cast = [...this.actors.values()];
    const bursts = cast.flatMap((actor) => burstsOf(this.world, actor, cast, this.groundOf(this.shownSet)));
    const camera = this.shotCamera;
    const view = camera ? mat4.lookAt(mat4.create(), camera.eye, camera.target, [0, 1, 0]) : this.engine.getEditorCamera()?.component.viewMatrix;
    this.grains.show(view ? bursts.flatMap(({ impact, age }) => grainsAt(impact, age)) : [], view ?? mat4.create());
  }

  /** Pose l’image voulue. Rend la caméra du plan, mise au point comprise. */
  public showFrame(frame: SequenceFrame, options: StageOptions): CameraPose | null {
    this.applyAmbiance(frame.shot);
    if (options.mode === 'shot' && frame.camera) applyShotCamera(this.engine, frame.camera);
    void this.props.sync(options.sets, frame.shot.id, options.hidden);
    this.shownSet = frame.shot.set;
    this.shotCamera = options.mode === 'shot' ? frame.camera : null;
    this.shotEye = this.shotCamera?.eye ?? null;
    this.layProps(frame);
    this.scenery.tread(frame.shot.set, ACTOR_IDS.flatMap((id, seed) => stepsBehind(frame.shot.actors[id], frame.actors[id]?.distance ?? 0, seed)));
    this.scenery.raiseDust(frame.shot.set, ACTOR_IDS.map((id) => {
      const [pose, actor] = [frame.actors[id], this.actors.get(id)];
      return pose && actor ? lastStrike(pose, strideOf(actor, pose)) : null;
    }));
    this.scenery.live(frame.shot.set, frame.local);
    this.scenery.watch(frame.shot.set, options.mode === 'shot' ? frame.camera : null, options.aspect);
    if (frame.camera) this.scenery.thin(frame.shot.set, frame.camera.eye);
    const placed = setProps(options.sets, frame.shot.set);
    const gathering = ACTOR_IDS.some((id) => gathersEmber(frame.actors[id]?.gestures ?? []));
    this.hotSpots = [
      ...(this.scenery.hotSpots(frame.shot.set, this.props.boxes(frame.shot.set) ?? [], (id) => {
        const model = placed.find((prop) => prop.id === id)?.model;
        return gathering && model === MODELS.emberBasket ? undefined : model;
      }) ?? []),
      ...(this.scenery.doorways(frame.shot.set, frame.shot.id) ?? []),
    ];
    this.air = this.scenery.air(frame.shot.set, frame.camera?.eye ?? [0, 0, 0]) ?? { floor: 0 };
    const footing = this.footingOf(frame.shot.set);
    for (const id of ACTOR_IDS) {
      const actor = this.actors.get(id);
      if (!actor) continue;
      actor.worn = CINEMATIC_SETS[frame.shot.set]?.scenery?.wornWay ?? false;
      driveStageActor(this.world, actor, frame.actors[id], footing);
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
    return camera;
  }

  /** Le ciel continue après la dernière image du plan, sans reposer la vallée. */
  public passTime(hour: number): void {
    this.valley.setSkyHour(hour);
    this.picture = { ...this.picture, sun: sunDirection(hour) };
  }

  /** Ce qu’un acteur pose au sol descend avec ses mains, jusqu’à la place que lui donne la séquence. */
  private layProps(frame: SequenceFrame): void {
    const laying = ACTOR_IDS.flatMap((id) => {
      const actor = frame.actors[id];
      return actor?.gestures.flatMap(({ clip, walking, time }) => (isLay(clip) && !walking ? LAYS[clip].map((lay) => ({ lay, time, actor })) : [])) ?? [];
    });
    this.props.shift(frame.shot.set, (prop) => {
      const found = laying.find(({ lay }) => lay.model === prop.model);
      return found && layShift(found.lay, found.time, prop, found.actor);
    });
  }

  /** L’expression se pose tout de suite ; le regard attend que le corps ait pris son geste. */
  private playFace(frame: SequenceFrame, id: ActorId, painted: boolean): void {
    const { world } = this;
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
  public subject(frame: SequenceFrame, id: ActorId): Subject | null {
    const pose = frame.actors[id];
    const actor = this.actors.get(id);
    if (!pose || !actor) return null;
    const scale = this.world.getComponent(actor.entity, TransformComponent)?.scale[1] || 1;
    return { feet: [pose.x, this.footingOf(frame.shot.set)(pose.x, pose.z), pose.z], height: ADULT_HEIGHT * scale };
  }

  /** Sur le visage : c’est lui qu’on regarde. */
  private focusOnSubject(camera: CameraPose, { feet, height }: Subject): number {
    return focusOnPoint(camera, [feet[0], feet[1] + height * 0.9, feet[2]]);
  }

  public groundOf(setName: string): (x: number, z: number) => number {
    const set = cinematicSet(setName);
    return (x, z) => (set ? setGroundAt(set, x, z) : null) ?? sampleValleyHeight(this.field, x, z);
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
    this.valley.followColony(ambianceColony(this.baseColony, ambiance));
    this.valley.setWeather(ambiance.weather);
    // Un plan coupe : son temps est là dès la première image, sans fondu.
    settleValleyWeather(this.env);
    this.valley.setSkyHour(ambiance.hour);
    this.valley.setCyclePaused(true);
    const set = cinematicSet(setName);
    const ground = { x: 0, y: this.groundOf(setName)(0, 0), z: 0 };
    applyValleyWeather(this.env, fogLift(camera, ground.y));
    syncOptionalPasses(this.env, false);
    // La pluie et la neige tombent là où la scène se joue, même si la colonie du studio est en pause.
    this.env.weatherPrecip?.moveTo(set?.sheltered ? { ...ground, y: OUT_OF_SIGHT } : fallPlace(camera, ground));
    this.env.weatherPrecip?.setPaused(false);
    this.scenery.setRain(ambiance.weather === 'rain' || ambiance.weather === 'rainstorm');
    if (set?.sun) this.aimSun(set.sun);
    this.clearGrass(set?.clearings?.filter((spot) => spot.shot === id) ?? []);
    this.roots.show(set?.island ? [setName] : [setName, VALLEY_ROOT]);
  }

  /** En pause, le jeu ne repeint plus son sol et ne replante plus son herbe : le studio le fait à l’entrée du plan. */
  private clearGrass(clearings: NonNullable<CinematicSet['clearings']>): void {
    setGrassFreeSpots(clearings);
    setBareSoil(clearings.filter((spot) => spot.bare));
    if (this.env.resourceManager) uploadValleyPathMask(this.env.resourceManager, this.engine.webGPUContext.device);
    const chunks = takeDirtyGrassChunks();
    if (chunks.length === 0) return;
    this.handles.grassLod.syncWear(chunks);
    this.handles.meadowScatter?.syncWear();
  }

  private aimSun({ pitchDeg, yawDeg, color, intensity }: NonNullable<CinematicSet['sun']>): void {
    const sun = this.env.sunEntity === null ? null : this.world.getComponent(this.env.sunEntity, TransformComponent);
    if (!sun || !this.env.sunLight) return;
    vec3.set(this.env.sunLight.color, ...color);
    this.env.sunLight.intensity = intensity;
    quat.fromEuler(sun.rotation, pitchDeg, yawDeg, 0);
    sun.updateLocalTransform();
    this.valley.refreshFrameLightFromScene(this.engine);
  }
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}
