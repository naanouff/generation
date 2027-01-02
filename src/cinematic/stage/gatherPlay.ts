import type { World } from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';
import { InhabitantIkComponent, refreshLimb } from '../../mocup/blockout/inhabitantIk';
import { LegBonesComponent } from '../../mocup/blockout/legBones';
import type { PropBox } from '../pickBox';
import { closeHand, holdHand, inBody, pointOf, pulse, smooth, wayInBody, type Point } from './bodyPlay';
import { bend } from './emberPlay';
import type { EmberSpot } from './sceneryStage';

/** En secondes. Elle remue les braises, s’arrête pour regarder les peaux, puis sort une braise du feu et la fait tomber dans le panier. */
export const GATHER = { stirs: { from: 0.2, to: 2.5, fade: 0.5 }, lifts: 4.5, over: 5.8, falls: 5.95, lands: 6.2, returns: 6.25, laid: 7 };
/** Le bâton, sa longueur et où la main le prend, depuis le bout qui touche la braise. En mètres. */
const STICK = { length: 0.62, held: 0.47 };
/** La braise dans le foyer : vers le panier, puis au-dessus du sol. Et le bâton posé, le bout dans le feu. */
const COAL = { toward: 0.19, up: 0.13, width: 0.075 };
const HOP = { ember: 0.15, hand: 0.05 };
/** Lâché, il tombe à plat sur les pierres du foyer, entre les jambes d’Awa. La main va se reposer. */
const DROP = { from: 7.08, lasts: 0.22, toward: [1, -0.16, 0.02] as Point };
const REST = { from: 7.05, lasts: 0.75 };

export type Gathered = { stick: { at: Point; turn: quat }; ember: EmberSpot };

/** `carried` : de 0, dans le foyer, à 1, au-dessus du panier. `back` : le bâton revenu au feu. `fallen` : la braise, du bâton au panier. `rest` et `dropped` : la main sur le genou, et le bâton lâché. */
export function gatherPlay(time: number): { stir: number; carried: number; back: number; fallen: number; rest: number; dropped: number; lean: number } {
  const stir = pulse(time, GATHER.stirs) * Math.sin((time - GATHER.stirs.from) * 5.2);
  const carried = smooth((time - GATHER.lifts) / (GATHER.over - GATHER.lifts));
  const back = smooth((time - GATHER.returns) / (GATHER.laid - GATHER.returns));
  const fallen = Math.min(1, Math.max(0, (time - GATHER.falls) / (GATHER.lands - GATHER.falls))) ** 2;
  const rest = smooth((time - REST.from) / REST.lasts);
  const dropped = Math.min(1, Math.max(0, (time - DROP.from) / DROP.lasts)) ** 2;
  return { stir, carried, back, fallen, rest, dropped, lean: 0.2 + 0.04 * stir + 0.14 * carried * (1 - back) + 0.08 * rest };
}

/** À genoux devant le foyer. Rend le bâton et la braise, dans le monde. */
export function gatherEmber(world: World, entity: number, hearth: PropBox, basket: PropBox, time: number, weight: number): Gathered | null {
  const ik = world.getComponent(entity, InhabitantIkComponent);
  const legs = world.getComponent(entity, LegBonesComponent);
  if (!ik || !legs || weight <= 0) return null;
  refreshLimb(world, entity);
  const { stir, carried, back, fallen, rest, dropped, lean } = gatherPlay(time);
  const out = carried * (1 - back);
  bend(world, entity, ik, weight * lean, 0);

  const [hearthX, hearthY, hearthZ] = hearth.position;
  const [basketX, basketY, basketZ] = basket.position;
  const way = vec3.normalize(vec3.create(), [basketX - hearthX, 0, basketZ - hearthZ]);
  const coal = vec3.scaleAndAdd(vec3.create(), [hearthX, hearthY + COAL.up, hearthZ], way, COAL.toward);
  const rimUp = basketY + basket.max[1] * basket.scale;
  const above = vec3.fromValues(basketX, rimUp + 0.03, basketZ + 0.02);
  const tip = vec3.lerp(vec3.create(), coal, above, out);
  tip[1] += HOP.ember * Math.sin(Math.PI * out);
  vec3.scaleAndAdd(tip, tip, way, 0.035 * stir);

  // La main reste du côté de l’épaule, et le bâton descend d’elle vers la braise.
  const shoulder = pointOf(world, ik.leftArm);
  const toward = vec3.subtract(vec3.create(), [shoulder[0], shoulder[1] - 0.3 + 0.22 * out, shoulder[2]], tip);
  toward[1] = Math.max(toward[1], 0.3);
  vec3.normalize(toward, toward);
  const grip = vec3.scaleAndAdd(vec3.create(), tip, toward, STICK.held);
  const fingers = wayInBody(world, entity, [-toward[0], -toward[1], -toward[2]]);
  const wrist = vec3.scaleAndAdd(vec3.create(), inBody(world, entity, [...grip] as Point), fingers, -0.1);
  wrist[1] += 0.03;
  // Le bâton posé, la main passe sur le genou levé et s’y arrête : la braise est à l’abri.
  const [kneeX, kneeY, kneeZ] = inBody(world, entity, pointOf(world, legs.left[1]));
  const rested: Point = [kneeX, kneeY + 0.085 + HOP.hand * Math.sin(Math.PI * rest), kneeZ - 0.11];
  holdHand(world, entity, 1, {
    wrist: between([...wrist] as Point, rested, rest),
    fingers: between(fingers, [-0.25, -0.3, 0.9], rest),
    palm: between([-0.6, -0.75, 0], [0, -1, -0.3], rest),
  }, weight);
  closeHand(world, entity, 1, 1 - 0.75 * smooth((time - GATHER.laid) / 0.3));

  const ember = vec3.lerp(vec3.create(), tip, [basketX, rimUp - 0.01, basketZ], fallen);
  if (time >= GATHER.returns) vec3.set(ember, basketX, rimUp - 0.01, basketZ);
  if (time < GATHER.falls) ember[1]! += 0.02;
  const caught = smooth((time - GATHER.lands) / 0.7);
  const basketWidth = (basket.max[0] - basket.min[0]) * basket.scale;
  const lies = vec3.normalize(vec3.create(), DROP.toward);
  vec3.normalize(toward, vec3.lerp(toward, toward, lies, dropped));
  return {
    stick: { at: [...vec3.scaleAndAdd(vec3.create(), tip, toward, STICK.length)] as Point, turn: quat.rotationTo(quat.create(), [0, 1, 0], [-toward[0], -toward[1], -toward[2]]) },
    ember: { at: [...ember] as Point, width: COAL.width + (basketWidth - COAL.width) * caught },
  };
}

const between = (from: Point, to: Point, share: number): Point => [...vec3.lerp(vec3.create(), from, to, share)] as Point;
