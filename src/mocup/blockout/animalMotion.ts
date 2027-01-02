import type { AnimalKind } from '../../game/model/animals';
import type { AnimalPose } from '../../game/systems/wildlife';
import type { WaterFloater } from './materials';
import type { MixerPose, StrideReader } from './poseMixer';

/** Mesures prises sur les modèles : longueurs en unités du fichier, multipliées par `scale` dans la scène. */
type AnimalBody = {
  scale: number;
  /** Du centre du modèle à la plante des pieds. */
  foot: number;
  halfWidth: number;
  halfLength: number;
  /** Avance du corps pendant un cycle de pattes de chaque clip. */
  walkStride: number;
  runStride: number;
  /** Au-delà, en m/s, la marche devient une course. */
  walkTop: number;
  topSpeed: number;
  /** Durée du clip `Mange`, en secondes. */
  mealSeconds: number;
  /** Du centre du modèle à sa ligne de flottaison, pour qui sait nager. */
  waterline?: number;
  /** Rayon du corps à la surface de l’eau. */
  floatRadius?: number;
  /** Ce que la bête voit : portée en mètres et demi-angle en degrés. */
  sight: { range: number; halfFovDeg: number };
  tread: AnimalTread;
};

/** L’empreinte d’une bête dans l’herbe et sur le sol, toujours plus légère que celle d’un humain. */
export type AnimalTread = {
  /** Rayon où l’herbe s’écarte, et sa force de 0 à 1. */
  grassRadius: number;
  grassPress: number;
  /** Largeur de la trace, usure par mètre et usure que la bête ne dépasse jamais. */
  trail: { radius: number; perMeter: number; ceiling: number };
};

export const ANIMAL_BODIES: Record<AnimalKind, AnimalBody> = {
  rabbit: {
    scale: 0.3, foot: 0.952, halfWidth: 0.25, halfLength: 0.5, walkStride: 0.5, runStride: 0.74, walkTop: 0.24, topSpeed: 1.8, mealSeconds: 3.2,
    sight: { range: 5, halfFovDeg: 85 },
    tread: { grassRadius: 0.55, grassPress: 0.6, trail: { radius: 0.4, perMeter: 0.24, ceiling: 0.14 } },
  },
  duck: {
    scale: 0.27, foot: 0.951, halfWidth: 0.38, halfLength: 0.4, walkStride: 0.54, runStride: 0.95, walkTop: 0.4, topSpeed: 1.1, mealSeconds: 3.5, waterline: 0.4, floatRadius: 0.62,
    sight: { range: 5, halfFovDeg: 80 },
    tread: { grassRadius: 0.5, grassPress: 0.6, trail: { radius: 0.4, perMeter: 0.24, ceiling: 0.14 } },
  },
  deer: {
    scale: 1.55, foot: 0.5, halfWidth: 0.15, halfLength: 0.33, walkStride: 0.235, runStride: 0.66, walkTop: 0.75, topSpeed: 2.6, mealSeconds: 4,
    sight: { range: 9, halfFovDeg: 80 },
    tread: { grassRadius: 0.95, grassPress: 0.8, trail: { radius: 0.5, perMeter: 0.32, ceiling: 0.2 } },
  },
  boar: {
    scale: 0.7, foot: 0.657, halfWidth: 0.4, halfLength: 0.7, walkStride: 0.35, runStride: 0.9, walkTop: 0.5, topSpeed: 2.2, mealSeconds: 3.65,
    sight: { range: 6, halfFovDeg: 65 },
    tread: { grassRadius: 1.05, grassPress: 0.9, trail: { radius: 0.55, perMeter: 0.38, ceiling: 0.25 } },
  },
};

const TELEPORT_METERS = 14;
const ACCELERATION = 2.5;
const TURN_PER_SECOND = 3.2;
/** Une bête arrivée ne repart que si sa halte s’éloigne vraiment : pas de piétinement. */
const ARRIVED_METERS = 0.12;
const LEAVING_METERS = 0.3;
const LONGEST_STEP_SECONDS = 1 / 30;
const MAX_STRIDES_PER_SECOND = 3;
const PADDLES_PER_SECOND = 0.7;
const FALL_PER_SECOND = 5;
const LYING = Math.PI / 2;

export type AnimalAct = 'stand' | 'eat' | 'walk' | 'run' | 'sleep' | 'down';

export type AnimalMotion = {
  x: number;
  z: number;
  yaw: number;
  /** Vitesse réelle au sol, en m/s. */
  speed: number;
  roll: number;
  act: AnimalAct;
  /** Secondes passées dans l’attitude en cours. */
  actSeconds: number;
  /** Nombre d’attitudes prises depuis le début : numérote les poses et varie les pauses. */
  acts: number;
};

export type AnimalTarget = Pick<AnimalPose, 'x' | 'z' | 'yaw' | 'gait'>;

export function startMotion(target: AnimalTarget): AnimalMotion {
  const down = target.gait === 'down';
  return {
    x: target.x,
    z: target.z,
    yaw: target.yaw,
    speed: 0,
    roll: down ? LYING : 0,
    act: down ? 'down' : target.gait === 'sleep' ? 'sleep' : 'stand',
    actSeconds: 0,
    acts: 0,
  };
}

/** Avance vers la position du jeu : la bête accélère, vire en marchant et ralentit avant sa halte. */
export function stepMotion(
  motion: AnimalMotion,
  kind: AnimalKind,
  target: AnimalTarget,
  seconds: number
): AnimalMotion {
  if (seconds <= 0) return motion;
  if (Math.hypot(target.x - motion.x, target.z - motion.z) > TELEPORT_METERS) return startMotion(target);
  const steps = Math.ceil(seconds / LONGEST_STEP_SECONDS);
  let next = motion;
  for (let step = 0; step < steps; step += 1) next = stepOnce(next, kind, target, seconds / steps);
  return next;
}

function stepOnce(motion: AnimalMotion, kind: AnimalKind, target: AnimalTarget, seconds: number): AnimalMotion {
  const { topSpeed } = ANIMAL_BODIES[kind];
  const dx = target.x - motion.x;
  const dz = target.z - motion.z;
  const distance = Math.hypot(dx, dz);
  const going = distance > (motion.speed > 0 ? ARRIVED_METERS : LEAVING_METERS);
  const turn = going ? turnBetween(motion.yaw, Math.atan2(dx, dz)) : 0;
  const yaw = motion.yaw + clamp(turn, TURN_PER_SECOND * seconds);
  const facing = Math.max(0, Math.cos(turn));
  const wanted = going ? Math.min(topSpeed, distance * 1.6) * facing : 0;
  const speed = going ? motion.speed + clamp(wanted - motion.speed, ACCELERATION * seconds) : 0;
  const fallen = target.gait === 'down' && !going;
  const act = actOf(motion, kind, target, going, speed);
  const changed = act !== motion.act;
  return {
    x: motion.x + Math.sin(yaw) * speed * seconds,
    z: motion.z + Math.cos(yaw) * speed * seconds,
    yaw,
    speed,
    roll: motion.roll + clamp((fallen ? LYING : 0) - motion.roll, FALL_PER_SECOND * seconds),
    act,
    actSeconds: changed ? 0 : motion.actSeconds + seconds,
    acts: motion.acts + (changed ? 1 : 0),
  };
}

function actOf(
  motion: AnimalMotion,
  kind: AnimalKind,
  target: AnimalTarget,
  going: boolean,
  speed: number
): AnimalAct {
  const { walkTop, mealSeconds } = ANIMAL_BODIES[kind];
  if (going) return speed > walkTop * (motion.act === 'run' ? 0.8 : 1.1) ? 'run' : 'walk';
  if (target.gait === 'down') return 'down';
  if (target.gait === 'sleep') return 'sleep';
  if (motion.act === 'eat') return motion.actSeconds < mealSeconds ? 'eat' : 'stand';
  if (motion.act !== 'stand') return 'stand';
  return motion.actSeconds < 0.8 + 2.4 * pick(motion) ? 'stand' : 'eat';
}

/** Le clip à jouer. La première image de `Mange` montre la bête debout : elle sert d’attente. */
export function animalClipPose(motion: AnimalMotion, kind: AnimalKind, afloat: boolean, pace: number): MixerPose {
  const { scale, walkStride, runStride } = ANIMAL_BODIES[kind];
  const pose = (clip: string, transition: number, rate = 1, strideRate = 0): MixerPose => ({
    poseId: motion.acts,
    transition,
    layers: [{ clip, weight: 1 }],
    rate,
    strideRate,
  });
  const strides = (length: number): number =>
    afloat ? PADDLES_PER_SECOND : Math.min(motion.speed / (length * scale), MAX_STRIDES_PER_SECOND / Math.max(1, pace));
  switch (motion.act) {
    case 'walk':
      return pose('Marche', 0.35, 1, strides(walkStride));
    case 'run':
      return pose(afloat ? 'Marche' : 'Court', 0.25, 1, strides(runStride));
    case 'eat':
      return pose('Mange', 0.3);
    case 'sleep':
      return pose('Dort', 1.4);
    case 'down':
      return pose('Mange', 0.25, 0);
    default:
      return pose('Mange', 0.4, 0);
  }
}

/** Marche et course suivent le sol parcouru, les autres clips suivent le temps. */
export const animalStrides: StrideReader = (clip, strides) =>
  clip === 'Marche' || clip === 'Court' ? strides - Math.floor(strides) : null;

/** Hauteur du centre du modèle : debout sur ses pattes, couchée sur le flanc, ou portée par l’eau. */
export function bodyHeight(
  motion: AnimalMotion,
  kind: AnimalKind,
  size: number,
  groundY: number,
  waterY: number | null
): { y: number; afloat: boolean } {
  const { scale, foot, halfWidth, waterline } = ANIMAL_BODIES[kind];
  const standing = groundY + (Math.cos(motion.roll) * foot + Math.sin(motion.roll) * halfWidth) * scale * size;
  if (waterline === undefined || waterY === null) return { y: standing, afloat: false };
  const floating = waterY + Math.cos(motion.roll) * waterline * scale * size;
  return floating > standing ? { y: floating, afloat: true } : { y: standing, afloat: false };
}

/** Une bête telle que la voient la sélection, l’herbe, le sol et les repères de mise au point. */
export type AnimalBodyState = {
  id: string;
  kind: AnimalKind;
  x: number;
  /** Sous les pattes, ou à la surface de l’eau. */
  y: number;
  z: number;
  yaw: number;
  radius: number;
  height: number;
  afloat: boolean;
  /** Où elle se rend, ou null une fois arrivée. */
  goal: { x: number; z: number } | null;
};

export function animalBodyState(
  id: string,
  kind: AnimalKind,
  size: number,
  motion: AnimalMotion,
  goal: { x: number; z: number },
  { y, afloat }: { y: number; afloat: boolean }
): AnimalBodyState {
  const { scale, foot, halfLength } = ANIMAL_BODIES[kind];
  const walking = motion.act !== 'down' && Math.hypot(goal.x - motion.x, goal.z - motion.z) > LEAVING_METERS;
  return {
    id,
    kind,
    x: motion.x,
    y,
    z: motion.z,
    yaw: motion.yaw,
    radius: halfLength * scale * size,
    height: 2 * foot * scale * size,
    afloat,
    goal: walking ? { x: goal.x, z: goal.z } : null,
  };
}

/** Les rides d’un nageur : autour de lui au repos, derrière lui quand il avance. */
export function swimmerRipple(motion: AnimalMotion, kind: AnimalKind, size: number, afloat: boolean): WaterFloater {
  const { floatRadius, scale } = ANIMAL_BODIES[kind];
  if (!afloat || !floatRadius) return [0, 0, 0, 0];
  const heading = Math.atan2(Math.sin(motion.yaw), Math.cos(motion.yaw));
  return [motion.x, motion.z, floatRadius * scale * size, motion.speed > 0 ? 10 + heading : -1];
}

function pick(motion: AnimalMotion): number {
  const value = Math.sin(motion.acts * 12.9898 + motion.x * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function clamp(value: number, limit: number): number {
  return Math.min(limit, Math.max(-limit, value));
}

function turnBetween(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}
