import { GltfAnimationPlayerComponent, TransformComponent, type SceneNode, type World } from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';
import { InhabitantIkComponent } from '../../mocup/blockout/inhabitantIk';
import { ADULT_GROUND_SINK, characterSize, MALE_IDLE_CLIP } from '../../mocup/blockout/inhabitantModels';
import { showInhabitantTool } from '../../mocup/blockout/inhabitantTools';
import { isStrideClip, stridesOver } from '../../mocup/blockout/locomotionPlayback';
import { applyMeshVisibility } from '../../mocup/blockout/meshVisibility';
import { PoseMixer } from '../../mocup/blockout/poseMixer';
import { loadUploadedProp } from '../../mocup/blockout/propModels';
import { applyPose, spawnMesh } from '../../mocup/blockout/spawn';
import { CAST } from '../../avatar/avatar';
import { wearAvatar } from '../../mocup/blockout/avatarBody';
import type { InhabitantBody } from '../../mocup/layout';
import type { ActorGesture, ActorPose } from '../evaluate';
import type { ActorId, Carry } from '../sequence';
import { MODELS } from '../sets/kit';
import { BASKET, carryBasket, sitInTheCold } from './bodyPlay';
import type { StageContext } from './propStage';
import type { EmberSpot } from './sceneryStage';

export const ACTOR_BODIES: Record<ActorId, InhabitantBody> = { awa: CAST.get('awa')!.body, tor: CAST.get('tor')!.body };

/** Le panier du tison : la braise est sous son bord, `up` au-dessus du fond. En mètres. */
const BASKET_EMBER = { up: 0.13, width: 0.22 };
/** Sa lumière part d’un peu plus loin devant, sinon elle brûle la poitrine et laisse le visage dans l’ombre. */
const BASKET_LAMP = { ahead: 0.32, up: 0.3 };
/** Un geste filmé où le corps est figé, et celui que le studio fait vivre par-dessus. */
const COLD_CLIP = 'Sitting_Cold';
const STILL_CLIP = 'Sitting_Idle';
const WALK_CLIPS = ['Walking_Woman', 'Walking', 'Casual_Walk'];

export type StageActor = {
  entity: number;
  body: InhabitantBody;
  mixer: PoseMixer | null;
  clips: readonly string[];
  walkClip: string;
  idleClip: string;
  carry: Carry | null;
  /** Assis dans le froid : l’instant de la boucle, et sa part dans la pose. */
  cold: { time: number; weight: number } | null;
  /** Le panier du tison, tenu à deux mains. */
  basket: SceneNode | null;
  basketAt: readonly [number, number, number] | null;
};

/** Un personnage de la distribution, tel que le studio d’avatar l’a réglé. */
export async function createCastActor(context: StageContext, entity: number, id: ActorId): Promise<StageActor> {
  const { world, scene, resourceManager, device } = context;
  wearAvatar(world, entity, CAST.get(id)!.avatar);
  const actor = createStageActor(world, entity, ACTOR_BODIES[id]);
  if (actor.clips.includes(STILL_CLIP)) actor.clips = [...actor.clips, COLD_CLIP];
  const file = MODELS.emberBasket;
  const { mesh, material } = await loadUploadedProp(resourceManager, device, { id: `studio-outdoor-${file}`, url: `/models/${file}.glb` });
  actor.basket = spawnMesh(scene, world, resourceManager, `${id}-panier-tison`, mesh, material, { x: 0, y: 0, z: 0 });
  applyMeshVisibility(world, actor.basket, false);
  return actor;
}

export function createStageActor(world: World, entity: number, body: InhabitantBody): StageActor {
  const clips = world.getComponent(entity, GltfAnimationPlayerComponent)?.clips.map((clip) => clip.name) ?? [];
  return {
    entity,
    body,
    mixer: null,
    clips,
    walkClip: WALK_CLIPS.find((clip) => clips.includes(clip)) ?? clips[0] ?? '',
    idleClip: clips.includes(MALE_IDLE_CLIP) ? MALE_IDLE_CLIP : (clips[0] ?? ''),
    carry: null,
    cold: null,
    basket: null,
    basketAt: null,
  };
}

/** Pose l’acteur où la séquence le veut. Sans clé dans le plan, il quitte la scène. */
export function driveStageActor(
  world: World,
  actor: StageActor,
  pose: Pick<ActorPose, 'x' | 'z' | 'yaw' | 'distance' | 'gestures' | 'carry'> | null,
  ground: (x: number, z: number) => number
): void {
  const transform = world.getComponent(actor.entity, TransformComponent);
  const player = world.getComponent(actor.entity, GltfAnimationPlayerComponent);
  if (!transform || !player) return;
  const cold = pose?.gestures.find(({ clip, walking }) => clip === COLD_CLIP && !walking);
  actor.cold = cold ? { time: cold.time, weight: cold.weight } : null;
  if (!pose) {
    vec3.set(transform.scale, 0, 0, 0);
    transform.updateLocalTransform();
    showCarry(world, actor, 'none');
    return;
  }
  const size = characterSize(world, actor.entity, actor.body);
  vec3.set(transform.scale, size, size, size);
  vec3.set(transform.position, pose.x, ground(pose.x, pose.z) - ADULT_GROUND_SINK, pose.z);
  quat.setAxisAngle(transform.rotation, [0, 1, 0], pose.yaw);
  transform.updateLocalTransform();

  if (!actor.mixer || player.source !== actor.mixer) {
    actor.mixer = new PoseMixer(player.clips);
    player.source = actor.mixer;
  }
  // La pose se lit dans le plan, jamais dans ce qui a été joué avant : en pause, l’image reste juste.
  actor.mixer.hold(
    pose.gestures.map((gesture) => {
      const clip = clipOf(actor, gesture);
      return { clip, weight: gesture.weight, time: gesture.time, strides: stridesOver(clip, pose.distance) };
    })
  );
  showCarry(world, actor, pose.carry);
}

/** Un acteur qui se déplace garde l’allure choisie si c’en est une, sinon il marche. */
function clipOf(actor: StageActor, { clip, walking }: ActorGesture): string {
  if (clip === COLD_CLIP && !walking) return STILL_CLIP;
  const known = clip !== COLD_CLIP && actor.clips.includes(clip);
  if (walking) return known && isStrideClip(clip) ? clip : actor.walkClip;
  return known ? clip : actor.idleClip;
}

/** La braise du panier porté : dans l’intro, c’est là que voyage le tison. */
export function carriedEmber(world: World, actor: StageActor): EmberSpot | null {
  if (!actor.basketAt) return null;
  const [x, y, z] = actor.basketAt;
  const [aheadX, , aheadZ] = vec3.transformQuat(vec3.create(), [0, 0, BASKET_LAMP.ahead], world.getComponent(actor.entity, TransformComponent)!.rotation);
  return { at: [x, y + BASKET_EMBER.up, z], width: BASKET_EMBER.width, lamp: [x + aheadX, y + BASKET_LAMP.up, z + aheadZ] };
}

/** Ce que le corps fait par-dessus son geste. Avant le regard, qui rattrape le buste, et avant la braise, qui suit le panier. */
export function playBody(world: World, actor: StageActor): void {
  if (actor.cold) sitInTheCold(world, actor.entity, actor.cold.time, actor.cold.weight);
  actor.basketAt = actor.basket && actor.carry === 'basket' ? carryBasket(world, actor.entity) : null;
  if (!actor.basket || !actor.basketAt) return;
  const [x, y, z] = actor.basketAt;
  const [, turnY, , turnW] = world.getComponent(actor.entity, TransformComponent)!.rotation;
  applyPose(world, actor.basket, { x, y, z, yaw: 2 * Math.atan2(turnY, turnW) + Math.PI / 2, scale: [BASKET.width, BASKET.width, BASKET.width] });
}

function showCarry(world: World, actor: StageActor, carry: Carry): void {
  if (actor.carry === carry) return;
  actor.carry = carry;
  const ik = world.getComponent(actor.entity, InhabitantIkComponent);
  // Le panier du jeu pend à une main : dans l’intro, c’est celui du tison, tenu à deux mains.
  if (ik) showInhabitantTool(world, ik, carry === 'axe' ? 'axe' : null);
  if (actor.basket) applyMeshVisibility(world, actor.basket, carry === 'basket');
}
