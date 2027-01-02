import { TransformComponent, type World } from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';
import { rotateTo } from '../../avatar/stage/gaze';
import { InhabitantIkComponent, refreshLimb } from '../../mocup/blockout/inhabitantIk';
import { LegBonesComponent } from '../../mocup/blockout/legBones';
import { armOf, chestOf, closeHand, holdHand, inBody, palmOf, parentOf, pointOf, pulse, rotationOf, SIDES, smooth, turnInBody, type Point, type Side } from './bodyPlay';

/** Les trois souffles sur la braise, en secondes. Le dernier dure : c’est lui qui la ranime. */
export const BLOWS = [
  { from: 1.2, to: 2, fade: 0.3 },
  { from: 2.6, to: 3.4, fade: 0.3 },
  { from: 4.7, to: 6, fade: 0.4 },
] as const;
/** Avant chaque souffle, on se redresse un peu pour prendre l’air. */
const INHALE = 0.7;
/** Le soupir de soulagement, quand la braise a pris. */
const SIGH = { from: 6.1, to: 7.2, fade: 0.5 };
/** Les brindilles, une à une : où est la main, de 0, au fagot, à 1, au-dessus de la braise. À `OFFERED`, elle attend. */
const OFFERED = 0.6;
const FEED: readonly (readonly [time: number, reach: number])[] = [
  [0, OFFERED], [1.9, OFFERED], [2.3, 1], [2.6, 1], [3.05, 0], [3.2, 0], [3.6, OFFERED], [3.8, OFFERED], [4.1, 1], [4.3, 1], [4.7, 0], [4.8, 0], [5.2, OFFERED], [6.4, OFFERED], [7.3, 0.35],
];
/** La brindille est lâchée dans le panier, puis la main en reprend une au fagot. */
export const DROPPED = [{ from: 2.45, to: 3.12 }, { from: 4.2, to: 4.75 }] as const;
/** En mètres : la brindille devant la main, et le recul de la main qui attend. */
const TWIG = { ahead: 0.24, back: 0.05, waits: 0.16 };
/** Le creux d’une main fermée, depuis le poignet, en mètres. Le fagot est plus épais qu’une brindille : il tient plus bas sous la paume. */
const GRIP = { ahead: 0.1, twig: 0.03, twigs: 0.062 };
/** Le panier sur les cuisses, dans le repère du corps : le bas du panier, au-dessus des genoux et en deçà. */
const LAP = { up: 0.29, back: 0.04 };

/** Le corps d’Awa à un instant du plan, en radians. */
export function blowPlay(time: number): { lean: number; shrug: number } {
  const blow = BLOWS.reduce((sum, span) => sum + pulse(time, span), 0);
  const inhale = BLOWS.reduce((sum, { from }) => sum + pulse(time, { from: from - INHALE, to: from + 0.1, fade: INHALE / 2 }), 0);
  return { lean: 0.66 + 0.12 * blow - 0.1 * inhale - 0.08 * smooth(time - SIGH.from), shrug: 0.1 * inhale + 0.12 * pulse(time, SIGH) };
}

/** Où en est la main qui donne les brindilles, et si elle en tient une. */
export function feedPlay(time: number): { reach: number; holds: boolean } {
  const next = FEED.findIndex(([at]) => at > time);
  const holds = !DROPPED.some(({ from, to }) => time >= from && time < to);
  if (next < 0) return { reach: FEED.at(-1)![1], holds };
  const [[from, before], [to, after]] = [FEED[Math.max(0, next - 1)]!, FEED[next]!];
  return { reach: before + (after - before) * smooth((time - from) / (to - from || 1)), holds };
}

/** À genoux, assise sur les talons, penchée sur le panier. Rend où il repose, dans le repère du corps. */
export function blowOnEmber(world: World, entity: number, time: number, weight: number): Point | null {
  const legs = world.getComponent(entity, LegBonesComponent);
  const ik = world.getComponent(entity, InhabitantIkComponent);
  if (!legs || !ik || weight <= 0) return null;
  refreshLimb(world, entity);
  takeLegs(world, entity, { left: 'right', right: 'right' }, weight);
  const [left, right] = [legs.left, legs.right].map(([, knee]) => inBody(world, entity, pointOf(world, knee))) as [Point, Point];
  const lap: Point = [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2 + LAP.up, (left[2] + right[2]) / 2 - LAP.back];
  const { lean, shrug } = blowPlay(time);
  bend(world, entity, ik, weight * lean, weight * shrug);
  return lap;
}

/** Un genou à terre, une main au fagot ; l’autre tend une brindille vers la braise. Rend la brindille et le fagot, dans le monde. */
export function feedEmber(
  world: World,
  entity: number,
  ember: readonly [number, number, number],
  time: number,
  weight: number
): { twig: { at: Point; turn: quat } | null; twigs: { at: Point; turn: quat } } | null {
  const ik = world.getComponent(entity, InhabitantIkComponent);
  const legs = world.getComponent(entity, LegBonesComponent);
  if (!ik || !legs || weight <= 0) return null;
  refreshLimb(world, entity);
  takeLegs(world, entity, { left: 'right', right: 'left' }, weight);
  const { reach, holds } = feedPlay(time);
  bend(world, entity, ik, weight * (0.12 + 0.16 * reach), weight * 0.1 * pulse(time, SIGH));

  const [hip, knee] = legs.left.map((bone) => inBody(world, entity, pointOf(world, bone)));
  const thigh = vec3.lerp(vec3.create(), hip!, knee!, 0.6);
  holdHand(world, entity, 1, { wrist: [thigh[0] + 0.05, thigh[1] + 0.225, thigh[2] - 0.02], fingers: [-0.35, -0.35, 1], palm: [0, -1, -0.3] }, weight);
  closeHand(world, entity, 1);

  const target = inBody(world, entity, ember as Point);
  const shoulder = inBody(world, entity, pointOf(world, ik.rightArm));
  const toward = vec3.subtract(vec3.create(), target, shoulder);
  toward[1] *= 0.5;
  vec3.normalize(toward, toward);
  const over = vec3.scaleAndAdd(vec3.create(), target, toward, -TWIG.ahead - 0.09);
  over[1] += 0.05;
  const offered = vec3.scaleAndAdd(vec3.create(), over, toward, -TWIG.waits);
  const pile = vec3.add(vec3.create(), thigh, [-0.16, 0.2, 0.02]);
  const wrist = reach < OFFERED ? vec3.lerp(vec3.create(), pile, offered, reach / OFFERED) : vec3.lerp(vec3.create(), offered, over, (reach - OFFERED) / (1 - OFFERED));
  // Au fagot, la main pique vers le bas ; devant la braise, elle pointe vers elle.
  const fingers = vec3.lerp(vec3.create(), [0.5, -0.6, 0.6], toward, Math.min(1, reach / OFFERED));
  holdHand(world, entity, -1, { wrist: [...wrist] as Point, fingers: [...fingers] as Point, palm: [0.75, -0.65, 0] }, weight);
  closeHand(world, entity, -1);

  const [hand, bundle] = [gripOf(world, ik, -1, GRIP.twig), gripOf(world, ik, 1, GRIP.twigs)];
  const aim = vec3.normalize(vec3.create(), vec3.subtract(vec3.create(), ember as vec3, hand.at));
  return {
    twig: holds ? { at: [...vec3.scaleAndAdd(vec3.create(), hand.at, aim, -TWIG.back)] as Point, turn: quat.rotationTo(quat.create(), [0, 1, 0], aim) } : null,
    twigs: { at: bundle.at, turn: quat.rotationTo(quat.create(), [1, 0, 0], bundle.across) },
  };
}

/** Le creux d’une main fermée, et l’axe de ce qu’elle tient. */
export function gripOf(world: World, ik: InhabitantIkComponent, side: Side, under: number): { at: Point; across: vec3 } {
  const hand = armOf(ik, side)[2];
  const turn = rotationOf(world, hand);
  const fingers = vec3.transformQuat(vec3.create(), [0, 1, 0], turn);
  const palm = vec3.transformQuat(vec3.create(), palmOf(side), turn);
  vec3.normalize(palm, palm);
  const at = vec3.scaleAndAdd(vec3.create(), pointOf(world, hand), fingers, GRIP.ahead);
  vec3.scaleAndAdd(at, at, palm, under);
  return { at: [...at] as Point, across: vec3.normalize(vec3.create(), vec3.cross(vec3.create(), fingers, palm)) };
}

export function bend(world: World, entity: number, ik: InhabitantIkComponent, lean: number, shrug: number): void {
  const chest = chestOf(world, ik);
  const spine = parentOf(world, chest);
  for (const bone of [parentOf(world, spine), spine, chest]) turnInBody(world, entity, bone, [lean / 3, 0, 0]);
  for (const side of SIDES) turnInBody(world, entity, parentOf(world, armOf(ik, side)[0]), [0, 0, side * shrug]);
}

type LegName = 'left' | 'right';

/** Chaque jambe prend la pose de celle qu’on lui donne. Les os sont symétriques : la jambe d’en face se copie en miroir. */
export function takeLegs(world: World, entity: number, from: Readonly<Record<LegName, LegName>>, weight: number): void {
  const legs = world.getComponent(entity, LegBonesComponent)!;
  const body = rotationOf(world, entity);
  const back = quat.conjugate(quat.create(), body);
  const played = (name: LegName): quat[] => legs[name].map((bone) => quat.multiply(quat.create(), back, rotationOf(world, bone)));
  const poses = { left: played('left'), right: played('right') };
  for (const name of ['left', 'right'] as const) {
    if (from[name] === name) continue;
    legs[name].forEach((bone, index) => {
      const [x, y, z, w] = poses[from[name]][index]!;
      const transform = world.getComponent(bone, TransformComponent)!;
      const before = quat.clone(transform.rotation);
      rotateTo(world, bone, quat.multiply(quat.create(), body, [x, -y, -z, w]));
      quat.slerp(transform.rotation, before, transform.rotation, weight);
      transform.updateLocalTransform();
      refreshLimb(world, bone);
    });
  }
}
