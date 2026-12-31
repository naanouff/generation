import { GltfAnimationPlayerComponent, TransformComponent, type World } from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';
import { InhabitantIkComponent, refreshLimb } from '../../mocup/blockout/inhabitantIk';
import { ADULT_GROUND_SINK, characterSize, MALE_IDLE_CLIP } from '../../mocup/blockout/inhabitantModels';
import { showInhabitantTool } from '../../mocup/blockout/inhabitantTools';
import { isStrideClip, stridesOver } from '../../mocup/blockout/locomotionPlayback';
import { PoseMixer } from '../../mocup/blockout/poseMixer';
import { CAST } from '../../avatar/avatar';
import { wearAvatar } from '../../mocup/blockout/avatarBody';
import type { InhabitantBody } from '../../mocup/layout';
import type { ActorGesture, ActorPose } from '../evaluate';
import type { ActorId, Carry } from '../sequence';
import type { EmberSpot } from './sceneryStage';

export const ACTOR_BODIES: Record<ActorId, InhabitantBody> = { awa: CAST.get('awa')!.body, tor: CAST.get('tor')!.body };

/** Au fond du panier, sous son bord, depuis la poignée. Les deux mesures sont en mètres. */
const BASKET_EMBER = { place: [0.02, -0.22, 0] as const, width: 0.24 };
const WALK_CLIPS = ['Walking_Woman', 'Walking', 'Casual_Walk'];

export type StageActor = {
  entity: number;
  body: InhabitantBody;
  mixer: PoseMixer | null;
  clips: readonly string[];
  walkClip: string;
  idleClip: string;
  carry: Carry | null;
};

/** Un personnage de la distribution, tel que le studio d’avatar l’a réglé. */
export function createCastActor(world: World, entity: number, id: ActorId): StageActor {
  wearAvatar(world, entity, CAST.get(id)!.avatar);
  return createStageActor(world, entity, ACTOR_BODIES[id]);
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
  const known = actor.clips.includes(clip);
  if (walking) return known && isStrideClip(clip) ? clip : actor.walkClip;
  return known ? clip : actor.idleClip;
}

/** La braise du panier porté : dans l’intro, c’est là que voyage le tison. */
export function carriedEmber(world: World, actor: StageActor): EmberSpot | null {
  const basket = actor.carry === 'basket' ? world.getComponent(actor.entity, InhabitantIkComponent)?.tools.basket : undefined;
  if (basket === undefined) return null;
  refreshLimb(world, actor.entity);
  const [x, y, z] = vec3.transformMat4(vec3.create(), BASKET_EMBER.place, world.getComponent(basket, TransformComponent)!.worldTransform);
  return { at: [x, y, z], width: BASKET_EMBER.width };
}

function showCarry(world: World, actor: StageActor, carry: Carry): void {
  if (actor.carry === carry) return;
  actor.carry = carry;
  const ik = world.getComponent(actor.entity, InhabitantIkComponent);
  if (ik) showInhabitantTool(world, ik, carry === 'none' ? null : carry);
}
