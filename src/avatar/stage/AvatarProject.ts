import type { Engine, ProjectLoadParams, RenderGraph, Scene } from '@naanouff/w3dts-core';
import { HierarchyComponent, TransformComponent } from '@naanouff/w3dts-core';
import { GizmoOverlayPass } from '@naanouff/w3dts-editor';
import type { Vec3 } from '../../cinematic/sequence';
import { vec3 } from 'gl-matrix';
import { createStageActor, driveStageActor, type StageActor } from '../../cinematic/stage/actors';
import { MoveGizmo } from '../../cinematic/stage/moveGizmo';
import { applyBlur } from '../../cinematic/stage/picture';
import { SetRoots, VALLEY_ROOT } from '../../cinematic/stage/setRoots';
import { applyShotCamera, freeStudioCamera, readFreeCamera } from '../../cinematic/stage/shotCamera';
import { openColony } from '../../game/step';
import { AvatarFaceComponent, showFaceShapes } from '../../mocup/blockout/avatarFace';
import { wearAvatar } from '../../mocup/blockout/avatarBody';
import { installHairTails } from '../../mocup/blockout/hairTail';
import { wearShape } from '../../mocup/blockout/bodyShape';
import { bodyFileOf, characterScaleForModel, loadCharacterSpawner, MALE_IDLE_CLIP, takesHairdo } from '../../mocup/blockout/inhabitantModels';
import { wearHairdo, wearOutfit } from '../../mocup/blockout/inhabitantOutfit';
import { INHABITANT_BODIES, type InhabitantBody } from '../../mocup/layout';
import { ValleyProject } from '../../mocup/ValleyProject';
import type { CastMember } from '../cast';
import type { Gaze } from '../face';
import type { Feet } from '../feet';
import type { Hands } from '../hands';
import { wornAs } from '../outfit';
import { portraitLens } from '../portrait';
import type { Side } from '../sides';
import { bodyForms } from './bodyForms';
import { ankleOf, FeetComponent, installFeet } from './feet';
import { GazeComponent, installGaze } from './gaze';
import { HandsComponent, installHands, wristOf } from './hands';
import { HUT_SPOT, hutGround, raiseHut } from './hutStage';
import { canRehearse } from './rehearsalFace';
import { loadStageCharacters } from './stageCharacters';

/** Le visage du corps au repos, qui penche un peu la tête. */
const HEAD_HEIGHT = 1.57;

export type AvatarView = 'face' | 'profile' | 'body';
/** Ce que tire le trident. */
export type Pulled = 'gaze' | `${Side}Hand` | `${Side}Foot`;

export type AvatarShown = {
  member: Pick<CastMember, 'body' | 'avatar' | 'shape' | 'outfit' | 'hairdo'>;
  weights: readonly number[];
  gaze: Gaze;
  /** Le point regardé : la tête et le cou suivent. Sans lui, seuls les yeux tournent, selon `gaze`. */
  target: Vec3 | null;
  hands: Hands;
  feet: Feet;
  /** La cible que tient le trident, s’il y en a une. */
  pulled: Pulled | null;
  /** L’attente qui respire, ou le corps immobile. */
  breathing: boolean;
  /** La version de gros plan, ou celle du jeu. */
  close: boolean;
};

/** Une seule personne dans une hutte, éclairée comme dans le jeu, le fond flou comme sur un portrait. */
export class AvatarProject extends ValleyProject {
  private stageEngine: Engine | null = null;
  private roots!: SetRoots;
  /** Les corps du studio, à part de ceux du jeu : leur maillage change avec la morphologie. */
  private spawns: Record<'close' | 'game', Awaited<ReturnType<typeof loadCharacterSpawner>>> | null = null;
  private readonly actors = new Map<string, StageActor>();
  private gizmo: MoveGizmo | null = null;
  /** Ce que tient le trident : un point sans modèle. */
  private handle = -1;
  private openHut: (eye: Vec3) => void = () => undefined;
  /** Le corps montré : la mise au point se fait sur sa tête. */
  private shownBody: InhabitantBody | null = null;

  /** La vallée reste cachée : on ne voit que la hutte. */
  protected override valleyRoot({ scene, world }: ProjectLoadParams): Scene {
    this.roots = new SetRoots(scene, world);
    return this.roots.of(VALLEY_ROOT);
  }

  protected override async initializeScene(params: ProjectLoadParams): Promise<void> {
    await super.initializeScene(params);
    const engine = params.engine as Engine;
    this.setCameraGuided(false);
    freeStudioCamera(engine);
    const { device } = engine.webGPUContext;
    const { world, field } = this.scene!;
    const { scene } = params;
    const forms = bodyForms;
    this.spawns = {
      close: await loadStageCharacters({ scene, world }, field, params.resourceManager, device, INHABITANT_BODIES, { forms }),
      game: await loadCharacterSpawner(scene, world, params.resourceManager, device, field, INHABITANT_BODIES, { forms }),
    };
    this.openHut = await raiseHut({ scene, roots: this.roots, world, resourceManager: params.resourceManager, device });
    installFeet(engine.scheduler);
    installHands(engine.scheduler);
    installGaze(engine.scheduler);
    installHairTails(engine.scheduler);
    this.gizmo = new MoveGizmo(engine, engine.webGPUContext.canvas as HTMLCanvasElement);
    this.handle = world.createEntity();
    world.addComponent(this.handle, new TransformComponent());
    // Le trident ne prend que ce qui a une place dans la hiérarchie.
    world.addComponent(this.handle, new HierarchyComponent());
    this.stageEngine = engine;
  }

  /** Le trident se dessine par-dessus l’image finie. */
  public override async configureRenderGraph(
    graph: RenderGraph,
    engine: Parameters<ValleyProject['configureRenderGraph']>[1],
    view: 'scene' | 'game'
  ): Promise<void> {
    await super.configureRenderGraph(graph, engine, view);
    if (view === 'scene') graph.addPass(GizmoOverlayPass.create(engine as Engine));
  }

  public override update(deltaTime: number, totalTime: number): void {
    super.update(deltaTime, totalTime);
    this.roots?.settle();
    const camera = this.stageEngine && readFreeCamera(this.stageEngine);
    if (!camera || !this.shownBody) return;
    this.openHut(camera.eye);
    applyBlur(this.stageEngine!, portraitLens(camera, [HUT_SPOT.x, this.headOf(this.shownBody), HUT_SPOT.z]));
  }

  public openStage(): void {
    this.followColony({ ...openColony(1), people: [] });
    this.setDepthOfField(false);
    this.setMotionBlur(false);
    this.setCyclePaused(true);
  }

  /** Vrai si cette tête a des formes et des yeux à bouger. */
  public canAct(body: InhabitantBody, close: boolean): boolean {
    return this.scene?.world.getComponent(this.actorOf(body, close).entity, AvatarFaceComponent) !== undefined;
  }

  /** Vrai si cette bouche s’ouvre : elle a une mâchoire. */
  public canSpeak(body: InhabitantBody, close: boolean): boolean {
    return (this.scene?.world.getComponent(this.actorOf(body, close).entity, AvatarFaceComponent)?.mouth.length ?? 0) > 0;
  }

  /** Où placer la cible du regard au départ : devant le visage, un peu sur le côté pour ne pas le cacher. */
  public targetStart(body: InhabitantBody): Vec3 {
    return [HUT_SPOT.x + 0.22, this.headOf(body), HUT_SPOT.z + 0.4];
  }

  /** Où est le poignet, ou la cheville : une cible posée là ne change rien tant qu’on ne la tire pas. */
  public limbStart({ body, outfit }: Pick<CastMember, 'body' | 'outfit'>, close: boolean, limb: 'hands' | 'feet', side: Side): Vec3 | null {
    const endOf = limb === 'hands' ? wristOf : ankleOf;
    return this.scene ? endOf(this.scene.world, this.actorOf(wornAs(body, outfit).body, close).entity, side) : null;
  }

  /** Prévient quand la souris tire une cible. */
  public followTarget(listener: (target: Vec3) => void): void {
    if (!this.gizmo) return;
    let start: Vec3 | null = null;
    this.gizmo.listener = {
      onMove: ([x, y, z]) => {
        start ??= [...this.scene!.world.getComponent(this.handle, TransformComponent)!.position] as unknown as Vec3;
        listener([start[0] + x, start[1] + y, start[2] + z]);
      },
      onEnd: () => (start = null),
    };
  }

  public show({ member, ...shown }: AvatarShown, seconds: number): void {
    if (!this.scene) return;
    const { world } = this.scene;
    const worn = wornAs(member.body, member.outfit);
    const current = this.actorOf(worn.body, shown.close);
    this.shownBody = member.body;
    for (const actor of this.actors.values()) if (actor !== current) driveStageActor(world, actor, null, hutGround);
    wearAvatar(world, current.entity, member.avatar, member.hairdo.stubble);
    wearOutfit(world, current.entity, worn.dress);
    wearHairdo(world, current.entity, member.hairdo);
    // Après la tenue et la coiffure : toutes deux se mettent à la morphologie.
    wearShape(world, current.entity, member.shape);
    const time = shown.breathing ? seconds : 0;
    const gestures = [{ clip: MALE_IDLE_CLIP, weight: 1, time, walking: false }];
    driveStageActor(world, current, { ...HUT_SPOT, yaw: 0, distance: 0, carry: 'none', gestures }, hutGround);
    showFaceShapes(world, current.entity, shown.weights, shown.gaze);
    this.aim(current, shown);
  }

  private aim({ entity }: StageActor, { target, hands, feet, pulled }: Omit<AvatarShown, 'member'>): void {
    const { world } = this.scene!;
    const looked = world.getComponent(entity, AvatarFaceComponent) ? target : null;
    world.getComponent(entity, GazeComponent)!.aims = looked ? [{ at: looked, weight: 1 }] : [];
    world.getComponent(entity, HandsComponent)!.holds = hands;
    world.getComponent(entity, FeetComponent)!.holds = feet;
    const targets: Record<Pulled, Vec3 | null | undefined> = {
      gaze: looked,
      leftHand: hands.left?.at,
      rightHand: hands.right?.at,
      leftFoot: feet.left?.at,
      rightFoot: feet.right?.at,
    };
    const held = pulled && targets[pulled];
    if (held) {
      const handle = world.getComponent(this.handle, TransformComponent)!;
      vec3.copy(handle.position, held as vec3);
      handle.updateLocalTransform();
    }
    this.gizmo?.attach(held ? this.handle : null);
    this.setCameraOrbitLocked(this.gizmo?.isBusy() ?? false);
  }

  private headOf(body: InhabitantBody): number {
    return hutGround(HUT_SPOT.x, HUT_SPOT.z) + HEAD_HEIGHT * characterScaleForModel(body);
  }

  /** Cadre la personne : la tête suit la taille de son âge. */
  public frame(view: AvatarView, body: InhabitantBody): void {
    if (!this.stageEngine || !this.scene) return;
    const feet = hutGround(HUT_SPOT.x, HUT_SPOT.z);
    const head = this.headOf(body);
    const eyes: Record<AvatarView, { eye: [number, number, number]; aim: number }> = {
      face: { eye: [HUT_SPOT.x + 0.1, head + 0.02, HUT_SPOT.z + 1.35], aim: head },
      profile: { eye: [HUT_SPOT.x + 1.25, head + 0.02, HUT_SPOT.z + 0.45], aim: head },
      // La même distance pour tous : on voit qui est petit.
      body: { eye: [HUT_SPOT.x - 0.3, feet + 1.35, HUT_SPOT.z + 3.6], aim: feet + 0.95 },
    };
    const { eye, aim } = eyes[view];
    applyShotCamera(this.stageEngine, { eye, target: [HUT_SPOT.x, aim, HUT_SPOT.z], fov: view === 'body' ? 42 : 30, focus: 1 });
  }

  /** Vrai si le nez, la mâchoire et le reste se règlent sur cette tête. */
  public hasFaceForms(body: InhabitantBody): boolean {
    return canRehearse(bodyFileOf(body));
  }

  /** Vrai si ce corps a le crâne nu : les autres ont leurs cheveux dans leur modèle. */
  public takesHairdo(body: InhabitantBody): boolean {
    return takesHairdo(body);
  }

  /** La hauteur montrée, en mètres. */
  public heightOf({ body, outfit }: Pick<CastMember, 'body' | 'outfit'>, close: boolean): number {
    const { entity } = this.actorOf(wornAs(body, outfit).body, close);
    return 1.9 * (this.scene?.world.getComponent(entity, TransformComponent)?.scale[1] ?? 0);
  }

  private actorOf(body: InhabitantBody, close: boolean): StageActor {
    const key = `${body} ${close}`;
    const known = this.actors.get(key);
    if (known) return known;
    const place = { ...HUT_SPOT, yaw: 0 };
    const spawn = this.spawns![close ? 'close' : 'game'];
    const { world } = this.scene!;
    const actor = createStageActor(world, spawn(body, place), body);
    world.addComponent(actor.entity, new GazeComponent());
    world.addComponent(actor.entity, new HandsComponent());
    world.addComponent(actor.entity, new FeetComponent(hutGround));
    this.actors.set(key, actor);
    return actor;
  }
}
