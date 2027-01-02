import { TransformComponent, type World } from '@naanouff/w3dts-core';
import { vec3 } from 'gl-matrix';
import { InhabitantIkComponent, refreshLimb } from '../../mocup/blockout/inhabitantIk';
import { LegBonesComponent } from '../../mocup/blockout/legBones';
import type { PropBox } from '../pickBox';
import type { Vec3 } from '../sequence';
import { MODELS } from '../sets/kit';
import { armOf, chestOf, closeHand, fromBody, holdHand, inBody, parentOf, pointOf, SIDES, smooth, turnInBody, wayInBody, type Grip, type Hold, type Point, type Side } from './bodyPlay';
import { bend, takeLegs } from './emberPlay';
import type { Shift } from './propStage';

type Way = { up: number; back: number };
/**
 * Une chose posée au sol, en secondes. Elle descend de `from` à `touch`, où un bout touche l’herbe, puis se couche jusqu’à `down`.
 * Les doigts s’ouvrent à `release`, et la main s’en va avant `away`.
 */
type Lay = {
  model: string;
  /** La main qui la porte. Sans elle, les deux. */
  side?: Side;
  /** D’où elle vient : au-dessus de sa place, et du côté de qui la pose, en mètres. */
  brought: Way;
  /** De combien elle penche tant qu’on la porte, en radians, et à quelle distance de son milieu est le bout qui touche. */
  dip: number;
  half: number;
  /** Par où la main ouverte s’en va. */
  leaves: Way;
  from: number;
  touch: number;
  down: number;
  release: number;
  away: number;
};

/** Hors champ, vers Tor. */
const ASIDE = { up: 0.36, back: 0.5 };
/** Tor pose la hache, puis le fagot. Awa pose le tison en dernier, et garde un moment les mains autour. */
export const LAYS = {
  Laying_Load: [
    // Le plan s’ouvre sur la main déjà à l’image. La pierre, plus lourde, touche avant le manche.
    { model: MODELS.axe, side: -1, brought: { up: 0.42, back: 0.3 }, dip: 0.3, half: 0.26, leaves: ASIDE, from: -1.15, touch: 0.75, down: 1.1, release: 1.3, away: 2.4 },
    { model: MODELS.faggot, side: 1, brought: { up: 0.4, back: 0.55 }, dip: 0.24, half: 0.22, leaves: ASIDE, from: 1.15, touch: 2.3, down: 2.6, release: 2.85, away: 4.05 },
  ],
  // Elle ramène les mains contre elle : il ne reste que le tison à l’image.
  Laying_Basket: [{ model: MODELS.emberBasket, brought: { up: 0.16, back: 0.75 }, dip: 0.09, half: 0.13, leaves: { up: 0.2, back: 0.9 }, from: 2.9, touch: 4.35, down: 4.65, release: 6, away: 7.4 }],
} as const satisfies Record<string, readonly Lay[]>;
export type LayPlay = keyof typeof LAYS;

/** Le dos se penche sur ce qu’on pose, en radians. Celui de Tor est presque à plat : il reste au-dessus du cadre. */
const LEAN = { Laying_Load: 0.95, Laying_Basket: 0.3 };
/** À quatre pattes : son bassin bascule et ses cuisses reculent, en radians. Sa jupe et ses genoux sortent du cadre. */
const CRAWL = { hips: 1.2, thighs: 0.9 };
/** La part de sa longueur qu’un bras tend sans se raidir. */
const ARM_REACH = 0.95;
/** La part de ce qui manque aux bras que le corps prend en se baissant. */
const LOWERS = 0.5;
/** Où sont les épaules d’Awa, depuis ses poignets : la caméra est à la place de ses yeux, on ne voit que ses bras. */
const HER_SHOULDERS = { up: 0.19, back: 0.35 };
/** Le creux de la main : devant le poignet, et sous la paume. */
const HOLLOW = { ahead: 0.1, under: 0.045 };
/** Où la main prend la hache : le long du manche, depuis son milieu, vers le bout sans pierre. */
const HANDLE = 0.08;
/** L’épaule de la main qui travaille avance, en radians par os du dos : le bassin reste en arrière. */
const SHOULDER = 0.16;
/** De combien les doigts plongent vers le sol, au-dessus d’une chose couchée. */
const DROOP = -0.3;
/** Les paumes sur les flancs du panier : où est le poignet, depuis son fond. `opens` : ce qu’elles s’écartent en le lâchant. */
const FLANK = { out: 0.105, up: 0.08, back: 0.145, opens: 0.05 };

/** Ce que font les doigts : serrés sur un manche, crochetés dans la corde, arrondis autour du panier, ouverts, puis au repos. */
const FIST: Grip = { fingers: [0.86, 0.92, 0.95, 0.98], thumb: 0.9 };
const HOOK: Grip = { fingers: [0.55, 0.68, 0.72, 0.62], thumb: 0.55 };
const CUP: Grip = { fingers: [0.2, 0.24, 0.28, 0.33], thumb: 0.22 };
const OPEN: Grip = { fingers: [0.02, 0.04, 0.06, 0.09], thumb: 0 };
const REST: Grip = { fingers: [0.12, 0.17, 0.22, 0.28], thumb: 0.12 };
/** Le pouce lâche d’abord, puis chaque doigt après l’autre. La main ne part qu’une fois ouverte. En secondes. */
const LETTING_GO = { lasts: 0.4, each: 0.07, leaves: 0.45, rests: 0.7 };

/** `raised` : de 1, encore en l’air, à 0, au sol. `tipped` : la part de son penchant, de 1 à 0. `gone` : la part de la main qui s’en va. */
export function layAt({ from, touch, down, release, away }: Lay, time: number): { raised: number; tipped: number; gone: number } {
  const leaves = release + LETTING_GO.leaves;
  return {
    raised: 1 - smooth((time - from) / (touch - from)),
    tipped: 1 - smooth((time - touch) / (down - touch)),
    gone: smooth((time - leaves) / (away - leaves)),
  };
}

/** De combien une chose est encore loin de sa place. `actor` : où est qui la pose. */
export function layShift(lay: Lay, time: number, place: { x: number; z: number; yaw: number }, actor: { x: number; z: number }): Shift {
  const { raised, tipped } = layAt(lay, time);
  const [x, y, z] = along(raised, lay.brought, place, actor);
  const roll = lay.dip * tipped;
  // Elle pivote autour du bout qui touche : lui ne bouge pas.
  const drawn = lay.half * (Math.cos(roll) - 1);
  return { move: [x + Math.cos(place.yaw) * drawn, y + Math.sin(roll) * lay.half, z - Math.sin(place.yaw) * drawn], roll };
}

function along(share: number, { up, back }: Way, place: { x: number; z: number }, actor: { x: number; z: number }): Vec3 {
  const [x, z] = [actor.x - place.x, actor.z - place.z];
  const far = Math.hypot(x, z) || 1;
  // Elle va d’abord vers sa place, puis tout droit : rien ne traîne dans l’herbe.
  const near = (back * share ** 1.5) / far;
  return [x * near, up * share, z * near];
}

/** La prise à cet instant : elle s’ouvre doigt après doigt, puis se détend. */
export function gripAt(held: Grip, { release }: Pick<Lay, 'release'>, time: number): Grip {
  const finger = (from: number, open: number, rest: number, turn: number): number => {
    const start = release + turn * LETTING_GO.each;
    const opened = from + (open - from) * smooth((time - start) / LETTING_GO.lasts);
    return opened + (rest - opened) * smooth((time - start - LETTING_GO.rests) / 0.6);
  };
  const [index, middle, ring, little] = held.fingers.map((from, at) => finger(from, OPEN.fingers[at]!, REST.fingers[at]!, at + 1)) as [number, number, number, number];
  return { fingers: [index, middle, ring, little], thumb: finger(held.thumb, OPEN.thumb, REST.thumb, 0) };
}

type Working = { side: Side; hold: Hold; grip: Grip };

/** À genoux, penché sur ce qu’il pose : chaque main suit sa chose jusqu’au sol, la lâche doigt après doigt et s’en va. */
export function layDown(world: World, entity: number, play: LayPlay, time: number, weight: number, boxOf: (model: string) => PropBox | null): void {
  const ik = world.getComponent(entity, InhabitantIkComponent);
  if (!ik || weight <= 0) return;
  refreshLimb(world, entity);
  takeLegs(world, entity, { left: 'right', right: 'right' }, weight);
  if (play === 'Laying_Load') crawl(world, entity, weight);
  bend(world, entity, ik, weight * LEAN[play], 0);
  const lays: readonly Lay[] = LAYS[play];
  const forward = lays.reduce((sum, lay) => sum + (lay.side ?? 0) * (1 - layAt(lay, time).raised) * (1 - layAt(lay, time).gone), 0);
  const chest = chestOf(world, ik);
  // Le dos est presque à plat : tourner les épaules, c’est rouler autour de la verticale.
  for (const bone of [parentOf(world, chest), chest]) turnInBody(world, entity, bone, [0, -forward * SHOULDER * weight, 0]);
  refreshLimb(world, entity);
  const working = lays.flatMap((lay): Working[] => {
    const box = boxOf(lay.model);
    if (!box) return [];
    return lay.side === undefined ? SIDES.map((side) => aroundBasket(world, entity, side, lay, time, box)) : [overLoad(world, entity, lay.side, lay, time, box)];
  });
  if (!working.length) return;
  const wrists = working.map(({ hold }) => fromBody(world, entity, hold.wrist));
  const behindCamera = play === 'Laying_Basket' ? 1 - layAt(lays[0]!, time).gone : 0;
  followArms(world, entity, working.map(({ side }, index) => ({ arm: armOf(ik, side), wrist: wrists[index]! })), behindCamera, weight);
  working.forEach(({ side, hold, grip }, index) => {
    holdHand(world, entity, side, { ...hold, wrist: inBody(world, entity, wrists[index]!) }, weight);
    closeHand(world, entity, side, grip);
  });
}

function crawl(world: World, entity: number, weight: number): void {
  const legs = world.getComponent(entity, LegBonesComponent)!;
  turnInBody(world, entity, legs.hips, [CRAWL.hips * weight, 0, 0]);
  refreshLimb(world, legs.hips);
  for (const [thigh, shin] of [legs.left, legs.right]) {
    turnInBody(world, entity, thigh, [CRAWL.thighs * weight, 0, 0]);
    refreshLimb(world, thigh);
    turnInBody(world, entity, shin, [-(CRAWL.hips + CRAWL.thighs) * weight, 0, 0]);
  }
}

/** Un bras tendu ne touche pas le sol : le corps s’avance et se baisse de ce qui lui manque. `under` : la part où il se tient derrière la caméra. */
function followArms(world: World, entity: number, hands: readonly { arm: Point; wrist: Point }[], under: number, weight: number): void {
  const transform = world.getComponent(entity, TransformComponent)!;
  const move = (by: vec3, share: number): void => {
    vec3.scaleAndAdd(transform.position, transform.position, by, share * weight);
    transform.updateLocalTransform();
    refreshLimb(world, entity);
  };
  const middle = (points: readonly Point[]): vec3 => points.reduce((sum, point) => vec3.scaleAndAdd(sum, sum, point, 1 / points.length), vec3.create());
  if (under > 0) {
    const [x, y, z] = inBody(world, entity, [...middle(hands.map(({ wrist }) => wrist))] as Point);
    const wanted = fromBody(world, entity, [x, y + HER_SHOULDERS.up, z - HER_SHOULDERS.back]);
    move(vec3.subtract(vec3.create(), wanted, middle(hands.map(({ arm }) => pointOf(world, arm[0])))), under);
  }
  for (let turn = 0; turn < 14; turn += 1) {
    const missing = vec3.create();
    for (const { arm, wrist } of hands) {
      const [shoulder, elbow, hand] = arm.map((bone) => pointOf(world, bone)) as [Point, Point, Point];
      const long = (vec3.distance(shoulder, elbow) + vec3.distance(elbow, hand)) * ARM_REACH;
      const far = vec3.distance(shoulder, wrist);
      if (far > long) vec3.scaleAndAdd(missing, missing, vec3.subtract(vec3.create(), wrist, shoulder), (far - long) / far);
    }
    // Il s’avance plus qu’il ne se baisse : plus bas, son ventre entrerait dans le cadre.
    missing[1] *= LOWERS;
    move(missing, 0.6);
  }
}

/** Une main sur la hache ou le fagot, couchés le long de leur X : elle les prend en travers, par-dessus. Le poignet garde le même angle du début à la fin. */
function overLoad(world: World, entity: number, side: Side, lay: Lay, time: number, box: PropBox): Working {
  const { gone, tipped } = layAt(lay, time);
  const [x, y, z] = box.position;
  const [bodyX, , bodyZ] = fromBody(world, entity, [0, 0, 0]);
  const leaving = along(gone, lay.leaves, { x, z }, { x: bodyX, z: bodyZ });
  const roll = lay.dip * tipped;
  const lengthwise: Point = [Math.cos(roll) * Math.cos(box.yaw), Math.sin(roll), -Math.cos(roll) * Math.sin(box.yaw)];
  const isAxe = lay.model === MODELS.axe;
  const [far, top] = isAxe ? [HANDLE, box.min[1] * box.scale + 0.05] : [0, box.max[1] * box.scale * 0.9];
  const [gripX, gripY, gripZ] = inBody(world, entity, [x + lengthwise[0] * far + leaving[0], y + lengthwise[1] * far + top + leaving[1], z + lengthwise[2] * far + leaving[2]]);
  const [acrossX, , acrossZ] = wayInBody(world, entity, [lengthwise[2], 0, -lengthwise[0]]);
  const ahead = acrossZ < 0 ? -1 : 1;
  const fingers = [...vec3.normalize(vec3.create(), [acrossX * ahead, DROOP, acrossZ * ahead])] as Point;
  const palm = wayInBody(world, entity, [lengthwise[0] * Math.sin(roll), -1, lengthwise[2] * Math.sin(roll)]);
  const wrist: Point = [gripX - fingers[0] * HOLLOW.ahead, gripY - fingers[1] * HOLLOW.ahead + HOLLOW.under, gripZ - fingers[2] * HOLLOW.ahead];
  return { side, hold: { wrist, fingers, palm, elbow: [side, 0.2, -0.6] }, grip: gripAt(isAxe ? FIST : HOOK, lay, time) };
}

/** Une main autour du panier. En le lâchant, elle s’écarte un peu, sans tourner le poignet. */
function aroundBasket(world: World, entity: number, side: Side, lay: Lay, time: number, box: PropBox): Working {
  const opened = smooth((time - lay.release) / (LETTING_GO.leaves + 0.15));
  const { gone, tipped } = layAt(lay, time);
  const [x, y, z] = box.position;
  const [bodyX, , bodyZ] = fromBody(world, entity, [0, 0, 0]);
  const leaving = along(gone, lay.leaves, { x, z }, { x: bodyX, z: bodyZ });
  const [middle, bottom, front] = inBody(world, entity, [x + leaving[0], y + leaving[1], z + leaving[2]]);
  const [aside, ahead] = [side * (FLANK.out + FLANK.opens * opened), -FLANK.back];
  // Le panier penche un peu : une main est plus haute que l’autre.
  const [alongX, , alongZ] = wayInBody(world, entity, [Math.cos(box.yaw), 0, -Math.sin(box.yaw)]);
  const tip = Math.sin(lay.dip * tipped) * (aside * alongX + ahead * alongZ);
  return {
    side,
    hold: { wrist: [middle + aside, bottom + FLANK.up + tip, front + ahead], fingers: [side * 0.38, 0.1, 0.9], palm: [-side * 0.9, 0.1, 0.42], elbow: [side * 0.8, -0.3, -0.5] },
    grip: gripAt(CUP, lay, time),
  };
}
