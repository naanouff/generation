import type { AnimalKind } from '../../game/model/animals';

type Gait = {
  /** Mètres parcourus par cycle de pattes. */
  stride: number;
  swing: number;
  hop: number;
  grazePitch: number;
  /** Demi-largeur du corps : hauteur de la bête couchée sur le flanc. */
  halfWidth: number;
  runSpeed: number;
};

const GAITS: Record<AnimalKind, Gait> = {
  rabbit: { stride: 0.7, swing: 0.7, hop: 0.12, grazePitch: 0.55, halfWidth: 0.09, runSpeed: 5 },
  deer: { stride: 1.3, swing: 0.5, hop: 0.02, grazePitch: 1.3, halfWidth: 0.16, runSpeed: 6 },
  boar: { stride: 1, swing: 0.45, hop: 0.015, grazePitch: 0.5, halfWidth: 0.19, runSpeed: 5 },
};

const TELEPORT_METERS = 14;
const EASE_PER_SECOND = 6;
const LYING = Math.PI / 2;

export type AnimalMotion = {
  x: number;
  z: number;
  yaw: number;
  phase: number;
  /** 0 à l’arrêt, 1 en marche. */
  pace: number;
  headPitch: number;
  roll: number;
};

export type AnimalTarget = { x: number; z: number; yaw: number; gait: 'graze' | 'walk' | 'down' };

export function startMotion(target: AnimalTarget): AnimalMotion {
  const roll = target.gait === 'down' ? LYING : 0;
  return { x: target.x, z: target.z, yaw: target.yaw, phase: 0, pace: 0, headPitch: 0, roll };
}

/** Suit la position du jeu sans la dépasser : une bête manquée court vers sa nouvelle halte. */
export function stepMotion(
  motion: AnimalMotion,
  kind: AnimalKind,
  target: AnimalTarget,
  hour: number,
  seconds: number
): AnimalMotion {
  if (seconds <= 0) return motion;
  const gait = GAITS[kind];
  const dx = target.x - motion.x;
  const dz = target.z - motion.z;
  const distance = Math.hypot(dx, dz);
  if (distance > TELEPORT_METERS) return startMotion(target);
  const step = Math.min(distance, gait.runSpeed * seconds);
  const moving = distance > 0.002;
  const ease = 1 - Math.exp(-EASE_PER_SECOND * seconds);
  const heading = distance > 0.02 ? Math.atan2(dx, dz) : motion.yaw;
  const down = target.gait === 'down' && distance - step < 0.05;
  const grazing = target.gait === 'graze' && !moving && headIsLow(hour, target.x);
  return {
    x: moving ? motion.x + (dx / distance) * step : motion.x,
    z: moving ? motion.z + (dz / distance) * step : motion.z,
    yaw: motion.yaw + turnBetween(motion.yaw, heading) * ease,
    phase: motion.phase + (step / gait.stride) * Math.PI * 2,
    pace: motion.pace + ((moving ? 1 : 0) - motion.pace) * ease,
    headPitch: motion.headPitch + ((grazing ? gait.grazePitch : 0) - motion.headPitch) * ease * 0.4,
    roll: motion.roll + ((down ? LYING : 0) - motion.roll) * ease,
  };
}

/** Rotation d’une patte autour de sa hanche. */
export function legSwing(motion: AnimalMotion, kind: AnimalKind, part: string): number {
  const { swing } = GAITS[kind];
  const hind = part.startsWith('hind');
  const right = part.endsWith('R');
  const offset = kind === 'rabbit' ? (hind ? Math.PI : 0) : hind === right ? 0 : Math.PI;
  return Math.sin(motion.phase + offset) * swing * motion.pace;
}

export function bodyLift(motion: AnimalMotion, kind: AnimalKind): number {
  const { hop, halfWidth } = GAITS[kind];
  return Math.abs(Math.sin(motion.phase / 2)) * hop * motion.pace + Math.sin(motion.roll) * halfWidth;
}

function headIsLow(hour: number, seed: number): boolean {
  return (((hour * 1.3 + seed) % 1) + 1) % 1 < 0.7;
}

function turnBetween(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}
