import { GltfAnimationPlayerComponent, TransformComponent, type World } from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';
import { InhabitantIkComponent } from '../../mocup/blockout/inhabitantIk';
import { ADULT_GROUND_SINK, MALE_IDLE_CLIP } from '../../mocup/blockout/inhabitantModels';
import { showInhabitantTool } from '../../mocup/blockout/inhabitantTools';
import { isStrideClip, stridesOver } from '../../mocup/blockout/locomotionPlayback';
import { PoseMixer } from '../../mocup/blockout/poseMixer';
import type { InhabitantBody } from '../../mocup/layout';
import type { ActorGesture, ActorPose } from '../evaluate';
import type { ActorId, Carry } from '../sequence';

export const ACTOR_BODIES: Record<ActorId, InhabitantBody> = {
  awa: 'corps-f-adulte',
  tor: 'corps-h-adulte',
};

const WALK_CLIPS = ['Walking_Woman', 'Walking', 'Casual_Walk'];

export type StageActor = {
  entity: number;
  mixer: PoseMixer | null;
  clips: readonly string[];
  walkClip: string;
  idleClip: string;
  carry: Carry | null;
};

export function createStageActor(world: World, entity: number): StageActor {
  const clips = world.getComponent(entity, GltfAnimationPlayerComponent)?.clips.map((clip) => clip.name) ?? [];
  return {
    entity,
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
  pose: ActorPose | null,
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
  vec3.set(transform.scale, 1, 1, 1);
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

function showCarry(world: World, actor: StageActor, carry: Carry): void {
  if (actor.carry === carry) return;
  actor.carry = carry;
  const ik = world.getComponent(actor.entity, InhabitantIkComponent);
  if (ik) showInhabitantTool(world, ik, carry === 'none' ? null : carry);
}
