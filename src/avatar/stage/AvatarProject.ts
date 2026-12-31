import type { Engine, ProjectLoadParams } from '@naanouff/w3dts-core';
import { TransformComponent } from '@naanouff/w3dts-core';
import { createStageActor, driveStageActor, type StageActor } from '../../cinematic/stage/actors';
import { applyShotCamera, freeStudioCamera } from '../../cinematic/stage/shotCamera';
import { openColony } from '../../game/step';
import { AvatarFaceComponent, showFaceShapes } from '../../mocup/blockout/avatarFace';
import { wearAvatar } from '../../mocup/blockout/avatarBody';
import { wearShape } from '../../mocup/blockout/bodyShape';
import { characterScaleForModel, loadCharacterSpawner, MALE_IDLE_CLIP } from '../../mocup/blockout/inhabitantModels';
import { wearOutfit } from '../../mocup/blockout/inhabitantOutfit';
import { sampleValleyHeight } from '../../mocup/blockout/valleyHeight';
import { INHABITANT_BODIES, type InhabitantBody } from '../../mocup/layout';
import { ValleyProject } from '../../mocup/ValleyProject';
import type { CastMember } from '../cast';
import type { Gaze } from '../face';
import { wornAs } from '../outfit';
import { bodyForms } from './bodyForms';
import { canRehearse } from './rehearsalFace';
import { loadStageCharacters } from './stageCharacters';

const SPOT = { x: 0, z: 6 };
/** Le visage du corps au repos, qui penche un peu la tête. */
const HEAD_HEIGHT = 1.57;

export type AvatarView = 'face' | 'profile' | 'body';

export type AvatarShown = {
  member: Pick<CastMember, 'body' | 'avatar' | 'shape' | 'outfit'>;
  weights: readonly number[];
  gaze: Gaze;
  /** L’attente qui respire, ou le corps immobile. */
  breathing: boolean;
  /** La version de gros plan, ou celle du jeu. */
  close: boolean;
};

/** La vallée vide et une seule personne, éclairée comme dans le jeu. */
export class AvatarProject extends ValleyProject {
  private stageEngine: Engine | null = null;
  /** Les corps du studio, à part de ceux du jeu : leur maillage change avec la morphologie. */
  private spawns: Record<'close' | 'game', Awaited<ReturnType<typeof loadCharacterSpawner>>> | null = null;
  private readonly actors = new Map<string, StageActor>();

  protected override async initializeScene(params: ProjectLoadParams): Promise<void> {
    await super.initializeScene(params);
    const engine = params.engine as Engine;
    this.setCameraGuided(false);
    freeStudioCamera(engine);
    const { device } = engine.webGPUContext;
    const { scene, world, field } = this.scene!;
    const forms = bodyForms;
    this.spawns = {
      close: await loadStageCharacters(this.scene!, params.resourceManager, device, INHABITANT_BODIES, { forms }),
      game: await loadCharacterSpawner(scene, world, params.resourceManager, device, field, INHABITANT_BODIES, { forms }),
    };
    this.stageEngine = engine;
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

  public show({ member, ...shown }: AvatarShown, seconds: number): void {
    if (!this.scene) return;
    const { world, field } = this.scene;
    const worn = wornAs(member.body, member.outfit);
    const current = this.actorOf(worn.body, shown.close);
    const ground = (x: number, z: number): number => sampleValleyHeight(field, x, z);
    for (const actor of this.actors.values()) if (actor !== current) driveStageActor(world, actor, null, ground);
    wearAvatar(world, current.entity, member.avatar);
    wearShape(world, current.entity, member.shape);
    wearOutfit(world, current.entity, worn.dress);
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

  /** Vrai si le nez, la mâchoire et le reste se règlent sur cette tête. */
  public hasFaceForms(body: InhabitantBody): boolean {
    return canRehearse(body);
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
    const place = { ...SPOT, yaw: 0 };
    const spawn = this.spawns![close ? 'close' : 'game'];
    const actor = createStageActor(this.scene!.world, spawn(body, place), body);
    this.actors.set(key, actor);
    return actor;
  }
}
