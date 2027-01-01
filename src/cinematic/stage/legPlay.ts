import { solveTwoBoneIk } from '@naanouff/w3dts-animation';
import { TransformComponent, type World } from '@naanouff/w3dts-core';
import { mat4, quat, vec3 } from 'gl-matrix';
import { InhabitantIkComponent, refreshLimb, rotateToward } from '../../mocup/blockout/inhabitantIk';
import { LegBonesComponent, type LegBones } from '../../mocup/blockout/legBones';
import { closeHand, fromBody, holdHand, inBody, parentOf, pointOf, pulse, rotationOf, SIDES, smooth, type Point } from './bodyPlay';
import { bend } from './emberPlay';

/** Où pose un pied : la cheville, vers où part le genou, et vers où pointent les orteils. */
type Step = { ankle: Point; knee: Point; toes: Point };
/** Les appuis du corps, dans son repère : le bassin, puis chaque pied. */
export type Stance = { hips: Point; left: Step; right: Step };

/** Un pied à plat : les orteils sont plus bas que la cheville, et un peu en dehors. */
const flat = (side: 1 | -1): Point => [side * 0.05, -0.11, 0.12];
/** Un genou à terre : le pied avant à plat, et le tibia arrière couché sur le sol. */
export const KNEELING: Stance = {
  hips: [0, 0.5, -0.02],
  left: { ankle: [0.16, 0.1, 0.34], knee: [0.15, 0.6, 1], toes: flat(1) },
  right: { ankle: [-0.11, 0.09, -0.2], knee: [-0.05, -0.5, 1], toes: [-0.02, -0.09, 0.07] },
};

/** Assis, puis debout au-dessus de ses pieds : il ne glisse pas. */
const SEATED = { hips: [0, 0.16, -0.04], left: [0.17, 0.18, 0.53], right: [-0.12, 0.04, 0.28] } as const satisfies Record<string, Point>;
const RISEN = { hips: [0, 0.85, 0.28], left: [0.17, 0.09, 0.42], right: [-0.15, 0.09, 0.28] } as const satisfies Record<string, Point>;
/** Se lever, en secondes : les pieds reviennent, le dos plonge, le bassin passe au-dessus des pieds, puis monte. */
const RISE = { feet: 0.55, over: { from: 0.25, lasts: 0.8 }, up: { from: 0.45, lasts: 1.15 } };
const PLUNGE = { from: 0.05, to: 1.5, fade: 0.65, lean: 0.62 };
/** Les mains poussent sur les genoux, puis les quittent. */
const PUSH = { from: 0, to: 1.15, fade: 0.35 };

/** `up` : de 0, assis, à 1, debout. `over` : la part du bassin déjà au-dessus des pieds. */
export function risePlay(time: number): { feet: number; over: number; up: number; lean: number; push: number } {
  return {
    feet: smooth(time / RISE.feet),
    over: smooth((time - RISE.over.from) / RISE.over.lasts),
    up: smooth((time - RISE.up.from) / RISE.up.lasts),
    lean: PLUNGE.lean * pulse(time, PLUNGE),
    push: pulse(time, PUSH),
  };
}

/** Assis au sol, il se lève en poussant sur ses genoux. Le geste filmé passe d’assis à debout de la même part. */
export function standUp(world: World, entity: number, time: number, weight: number): void {
  const ik = world.getComponent(entity, InhabitantIkComponent);
  const legs = world.getComponent(entity, LegBonesComponent);
  if (!ik || !legs || weight <= 0) return;
  const { feet, over, up, lean, push } = risePlay(time);
  const ankle = (name: 'left' | 'right'): Point => mix(SEATED[name], RISEN[name], feet);
  refreshLimb(world, entity);
  plantLegs(world, entity, {
    hips: [0, SEATED.hips[1] + (RISEN.hips[1] - SEATED.hips[1]) * up, SEATED.hips[2] + (RISEN.hips[2] - SEATED.hips[2]) * over],
    left: { ankle: ankle('left'), knee: [0.2, 0.5, 1], toes: flat(1) },
    right: { ankle: ankle('right'), knee: [-0.9 + 0.7 * feet, 0.5 * feet, 1], toes: flat(-1) },
  }, weight * Math.max(feet, up));
  bend(world, entity, ik, weight * lean, 0);
  if (push <= 0) return;
  for (const side of SIDES) {
    const [x, y, z] = inBody(world, entity, pointOf(world, (side === 1 ? legs.left : legs.right)[1]));
    holdHand(world, entity, side, { wrist: [x - side * 0.01, y + 0.07, z - 0.09], fingers: [-side * 0.15, -0.35, 1], palm: [0, -1, -0.3] }, weight * push);
    closeHand(world, entity, side, 0.35 * push);
  }
}

/** Pose le bassin et les deux pieds où on les veut, quel que soit le geste filmé. */
export function plantLegs(world: World, entity: number, stance: Stance, weight: number): void {
  const legs = world.getComponent(entity, LegBonesComponent);
  if (!legs || weight <= 0) return;
  refreshLimb(world, entity);
  const hips = transformOf(world, legs.hips);
  const inParent = mat4.invert(mat4.create(), transformOf(world, parentOf(world, legs.hips)).worldTransform)!;
  const wanted = vec3.transformMat4(vec3.create(), fromBody(world, entity, stance.hips), inParent);
  vec3.lerp(hips.position, hips.position, wanted, weight);
  hips.updateLocalTransform();
  refreshLimb(world, legs.hips);
  plantLeg(world, entity, legs.left, stance.left, weight);
  plantLeg(world, entity, legs.right, stance.right, weight);
}

function plantLeg(world: World, entity: number, [thigh, shin, foot, toes]: LegBones, step: Step, weight: number): void {
  const turns = [thigh, shin, foot].map((bone) => transformOf(world, bone));
  const played = turns.map(({ rotation }) => quat.clone(rotation));
  const root = pointOf(world, thigh);
  const [upper, lower] = [vec3.distance(root, pointOf(world, shin)), vec3.distance(pointOf(world, shin), pointOf(world, foot))];
  const body = rotationOf(world, entity);
  const pole = vec3.transformQuat(vec3.create(), step.knee, body);
  vec3.normalize(pole, pole);
  const toward = vec3.subtract(vec3.create(), fromBody(world, entity, step.ankle), root);
  const reach = Math.min(vec3.length(toward), (upper + lower) * 0.995);
  vec3.normalize(toward, toward);
  const along = (way: vec3, length: number): Point => [...vec3.scaleAndAdd(vec3.create(), root, way, length)] as Point;
  const solved = solveTwoBoneIk(root, along(pole, upper), along(pole, upper + lower), along(toward, reach));
  rotateToward(world, thigh, pointOf(world, shin), solved.mid);
  refreshLimb(world, thigh);
  rotateToward(world, shin, pointOf(world, foot), solved.end);
  refreshLimb(world, shin);
  const pointing = vec3.transformQuat(vec3.create(), step.toes, body);
  rotateToward(world, foot, pointOf(world, toes), [...vec3.add(vec3.create(), pointOf(world, foot), pointing)] as Point);
  turns.forEach((transform, index) => {
    quat.slerp(transform.rotation, played[index]!, transform.rotation, weight);
    transform.updateLocalTransform();
  });
  refreshLimb(world, thigh);
}

const transformOf = (world: World, bone: number): TransformComponent => world.getComponent(bone, TransformComponent)!;
const mix = (from: Point, to: Point, share: number): Point => [...vec3.lerp(vec3.create(), from, to, share)] as Point;
