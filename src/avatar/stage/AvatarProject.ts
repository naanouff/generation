import type { Engine, ProjectLoadParams } from '@naanouff/w3dts-core';
import { TransformComponent } from '@naanouff/w3dts-core';
import { createStageActor, driveStageActor, type StageActor } from '../../cinematic/stage/actors';
import { applyShotCamera, freeStudioCamera } from '../../cinematic/stage/shotCamera';
import { openColony } from '../../game/step';
import { AvatarFaceComponent, showFaceShapes } from '../../mocup/blockout/avatarFace';
import { wearAvatar } from '../../mocup/blockout/avatarBody';
import { characterScaleForModel, loadCharacterSpawner, MALE_IDLE_CLIP } from '../../mocup/blockout/inhabitantModels';
import { wearOutfit } from '../../mocup/blockout/inhabitantOutfit';
import { sampleValleyHeight } from '../../mocup/blockout/valleyHeight';
import type { InhabitantBody, InhabitantDress } from '../../mocup/layout';
import { ValleyProject } from '../../mocup/ValleyProject';
import type { Gaze } from '../face';
import type { Avatar } from '../traits';
import { rehearsalFace } from './rehearsalFace';

/** Les corps dont la tête sait déjà jouer, avec un visage d’essai. */
const ACTING_BODIES: readonly InhabitantBody[] = ['corps-f-adulte', 'corps-h-adulte', 'corps-f-passante', 'corps-h-passant'];
const SPOT = { x: 0, z: 6 };
/** Le visage du corps au repos, qui penche un peu la tête. */
const HEAD_HEIGHT = 1.57;

export type AvatarView = 'face' | 'profile' | 'body';

export type AvatarShown = {
  body: InhabitantBody;
  avatar: Avatar;
  dress: InhabitantDress;
  weights: readonly number[];
  gaze: Gaze;
  /** L’attente qui respire, ou le corps immobile. */
  breathing: boolean;
};

/** La vallée vide et une seule personne, éclairée comme dans le jeu. */
export class AvatarProject extends ValleyProject {
  private stageEngine: Engine | null = null;
  private spawnActing: ((body: InhabitantBody, place: { x: number; z: number; yaw: number }) => number) | null = null;
  private readonly actors = new Map<InhabitantBody, StageActor>();

  protected override async initializeScene(params: ProjectLoadParams): Promise<void> {
    await super.initializeScene(params);
    const engine = params.engine as Engine;
    const { scene, world, field } = this.scene!;
    this.setCameraGuided(false);
    freeStudioCamera(engine);
    const { device } = engine.webGPUContext;
    this.spawnActing = await loadCharacterSpawner(scene, world, params.resourceManager, device, field, ACTING_BODIES, rehearsalFace);
    this.stageEngine = engine;
  }

  public openStage(): void {
    this.followColony({ ...openColony(1), people: [] });
    this.setDepthOfField(false);
    this.setMotionBlur(false);
    this.setCyclePaused(true);
  }

  /** Vrai si cette tête a des formes et des yeux à bouger. */
  public canAct(body: InhabitantBody): boolean {
    return this.scene?.world.getComponent(this.actorOf(body).entity, AvatarFaceComponent) !== undefined;
  }

  public show(shown: AvatarShown, seconds: number): void {
    if (!this.scene) return;
    const { world, field } = this.scene;
    const current = this.actorOf(shown.body);
    const ground = (x: number, z: number): number => sampleValleyHeight(field, x, z);
    for (const actor of this.actors.values()) if (actor !== current) driveStageActor(world, actor, null, ground);
    wearAvatar(world, current.entity, shown.avatar);
    wearOutfit(world, current.entity, shown.dress);
    const time = shown.breathing ? seconds : 0;
    const gestures = [{ clip: MALE_IDLE_CLIP, weight: 1, time, walking: false }];
    driveStageActor(world, current, { ...SPOT, yaw: 0, distance: 0, carry: 'none', gestures }, ground);
    showFaceShapes(world, current.entity, shown.weights, shown.gaze);
  }

  /** Cadre la personne : la tête suit la taille de son âge. */
  public frame(view: AvatarView, body: InhabitantBody): void {
    if (!this.stageEngine || !this.scene) return;
    const feet = sampleValleyHeight(this.scene.field, SPOT.x, SPOT.z);
    const head = feet + HEAD_HEIGHT * characterScaleForModel(body);
    const eyes: Record<AvatarView, { eye: [number, number, number]; aim: number }> = {
      face: { eye: [SPOT.x + 0.1, head + 0.02, SPOT.z + 1.35], aim: head },
      profile: { eye: [SPOT.x + 1.25, head + 0.02, SPOT.z + 0.45], aim: head },
      // La même distance pour tous : on voit qui est petit.
      body: { eye: [SPOT.x + 0.8, feet + 1.35, SPOT.z + 3.6], aim: feet + 0.95 },
    };
    const { eye, aim } = eyes[view];
    applyShotCamera(this.stageEngine, { eye, target: [SPOT.x, aim, SPOT.z], fov: view === 'body' ? 42 : 30, focus: 1 });
  }

  /** La hauteur montrée, en mètres. */
  public heightOf(body: InhabitantBody): number {
    return 1.9 * (this.scene?.world.getComponent(this.actorOf(body).entity, TransformComponent)?.scale[1] ?? 0);
  }

  private actorOf(body: InhabitantBody): StageActor {
    const known = this.actors.get(body);
    if (known) return known;
    const place = { ...SPOT, yaw: 0 };
    const spawn = ACTING_BODIES.includes(body) ? this.spawnActing! : this.scene!.inhabitantBodies.spawn;
    const actor = createStageActor(this.scene!.world, spawn(body, place), body);
    this.actors.set(body, actor);
    return actor;
  }
}
