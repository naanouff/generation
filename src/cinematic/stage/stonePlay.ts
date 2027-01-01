import type { World } from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';
import { InhabitantIkComponent, refreshLimb } from '../../mocup/blockout/inhabitantIk';
import { LegBonesComponent } from '../../mocup/blockout/legBones';
import { armOf, chestOf, closeHand, elbowOf, holdHand, inBody, pointOf, pulse, smooth, type Point } from './bodyPlay';
import { bend, gripOf } from './emberPlay';
import { KNEELING, plantLegs } from './legPlay';

/** Les deux chocs, en secondes. */
export const STRIKES = [1.15, 1.95] as const;
/** La main monte, frappe d’un coup sec, puis rebondit. */
const SWING = { rise: 0.5, drop: 0.11, bounce: 0.25, high: 0.24, rest: 0.1 };
/** Il lève le galet taillé devant ses yeux, puis l’oublie : un poisson vient de sauter. */
const STUDY = { from: 2.5, to: 4.7, fade: 0.55 };
const LOWER = 4.4;
/** Le creux de la main : devant le poignet, puis sous la paume. Et l’écart des deux pierres quand elles se touchent. En mètres. */
const HOLLOW = { ahead: 0.1, under: 0.055 };
const TOUCH = 0.065;
/** Le bras qui frappe : le coude reste près du flanc, et l’avant-bras pivote autour de lui, la main dans son prolongement. */
const HAMMER = { elbow: [-0.45, -0.88, 0.05], ahead: [0.42, -0.08, 0.9], lift: 0.6 / SWING.high } as const;

/** `gap` : ce qui sépare les deux pierres. `study` et `lowered` : de 0 à 1. */
export function stonePlay(time: number): { gap: number; study: number; lowered: number } {
  const swings = STRIKES.map((hit) => {
    if (time <= hit) return time < hit - SWING.drop ? SWING.high * smooth((time - hit + SWING.drop + SWING.rise) / SWING.rise) : SWING.high * (1 - ((time - hit + SWING.drop) / SWING.drop) ** 2);
    return 0.06 * Math.sin(Math.min(1, (time - hit) / SWING.bounce) * Math.PI);
  });
  // Entre deux chocs, la main repart de la pierre ; avant le premier, elle attend un peu plus haut.
  const next = STRIKES.findIndex((hit) => time <= hit);
  const waiting = SWING.rest * (1 - smooth((time - 0.3) / 0.25));
  const gap = next < 0 ? swings.at(-1)! : Math.max(swings[next]!, next === 0 ? waiting : swings[next - 1]!);
  return { gap, study: pulse(time, STUDY), lowered: smooth((time - LOWER) / 0.7) };
}

type Held = { at: Point; turn: quat };

/** Un genou à terre au bord de l’eau, une pierre dans chaque main. Rend les deux pierres, dans le monde. */
export function shapeStone(world: World, entity: number, time: number, weight: number): { hammer: Held; core: Held } | null {
  const ik = world.getComponent(entity, InhabitantIkComponent);
  const legs = world.getComponent(entity, LegBonesComponent);
  if (!ik || !legs || weight <= 0) return null;
  refreshLimb(world, entity);
  plantLegs(world, entity, KNEELING, weight);
  const { gap, study, lowered } = stonePlay(time);
  // Le dos accompagne la main : il se redresse quand elle monte, et plonge avec elle.
  bend(world, entity, ik, weight * (0.24 - 0.3 * gap - 0.1 * study - 0.06 * lowered), 0);
  const [x, y, z] = inBody(world, entity, pointOf(world, chestOf(world, ik)));
  const [kneeX, kneeY, kneeZ] = inBody(world, entity, pointOf(world, legs.left[1]));
  const [shoulder, elbow, wrist] = armOf(ik, -1).map((bone) => pointOf(world, bone)) as [Point, Point, Point];
  const [upper, lower] = [vec3.distance(shoulder, elbow), vec3.distance(elbow, wrist)];
  const pivot = add(inBody(world, entity, shoulder), HAMMER.elbow, upper / vec3.length(HAMMER.elbow as Point));
  const swung = (angle: number): Point => {
    const [side, up, ahead] = vec3.normalize(vec3.create(), HAMMER.ahead as Point) as Point;
    return [side, up * Math.cos(angle) + ahead * Math.sin(angle), ahead * Math.cos(angle) - up * Math.sin(angle)];
  };
  const palmOver = (fingers: Point): Point => [0.35, -fingers[2], fingers[1]];

  const struck = add(hollow(add(pivot, swung(0), lower), swung(0), palmOver(swung(0))), [0, -TOUCH, 0]);
  const offered = { fingers: [-0.55, 0.12, 0.8] as Point, palm: [0, 1, -0.15] as Point };
  const work = hollow(struck, offered.fingers, offered.palm, -1);
  const core = between(between(work, [x + 0.08, y - 0.1, z + 0.4], study), [x + 0.17, y - 0.2, z + 0.32], lowered);
  const fingers = between(offered.fingers, [-0.55, 0.3, 0.75], study);
  holdHand(world, entity, 1, { wrist: core, fingers, palm: between(offered.palm, [0, 1, -0.35], study) }, weight);

  // Quand il regarde le galet, l’autre main se pose sur le genou levé.
  const rest = Math.max(study, lowered);
  const blow = swung(gap * HAMMER.lift);
  holdHand(world, entity, -1, {
    wrist: between(add(pivot, blow, lower), [kneeX - 0.07, kneeY + 0.09, kneeZ - 0.12], rest),
    fingers: between(blow, [0.35, -0.25, 0.9], rest),
    palm: between(palmOver(blow), [0.2, -1, -0.2], rest),
    elbow: between([...HAMMER.elbow], elbowOf(-1), rest),
  }, weight);
  closeHand(world, entity, 1, 0.5);
  closeHand(world, entity, -1, 0.62);
  const stone = (side: 1 | -1): Held => {
    const { at, across } = gripOf(world, ik, side, HOLLOW.under);
    return { at, turn: quat.rotationTo(quat.create(), [1, 0, 0], across) };
  };
  return { hammer: stone(-1), core: stone(1) };
}

function add(from: Point, way: readonly [number, number, number], length = 1): Point {
  return [from[0] + way[0] * length, from[1] + way[1] * length, from[2] + way[2] * length];
}

function between(from: Point, to: Point, share: number): Point {
  return [...vec3.lerp(vec3.create(), from, to, share)] as Point;
}

/** Du poignet au creux de la main. `way` à −1 : du creux au poignet. */
function hollow(from: Point, fingers: Point, palm: Point, way: 1 | -1 = 1): Point {
  const ahead = add(from, fingers, (way * HOLLOW.ahead) / vec3.length(fingers));
  return add(ahead, palm, (way * HOLLOW.under) / vec3.length(palm));
}
