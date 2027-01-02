import { evaluateFace, type FaceState } from './faceTrack';
import { evaluateFire } from './fireTrack';
import { spokenAt, type Spoken } from './lines';
import {
  ACTOR_IDS,
  type ActorId,
  type ActorKey,
  type CameraKey,
  type Carry,
  type Ease,
  type Sequence,
  type Shot,
  type Vec3,
} from './sequence';

export type CameraPose = { eye: Vec3; target: Vec3; fov: number; focus: number };

/** Un geste à un instant : ce qu’il faut pour montrer la même pose en lecture, en pause ou en reculant. */
export type ActorGesture = {
  clip: string;
  walking: boolean;
  /** Secondes depuis le début du geste. */
  time: number;
  weight: number;
};

export type ActorPose = {
  x: number;
  z: number;
  yaw: number;
  /** Le clip de la clé de départ ; un acteur qui marche joue la marche à la place. */
  clip: string;
  carry: Carry;
  walking: boolean;
  /** Mètres par seconde, sur le segment en cours. */
  speed: number;
  /** Mètres parcourus depuis le début du plan. */
  distance: number;
  /** Le geste en cours, précédé de celui qu’il remplace tant que le fondu dure. */
  gestures: readonly ActorGesture[];
};

export type SequenceFrame = {
  shotIndex: number;
  shot: Shot;
  /** Secondes depuis le début du plan. */
  local: number;
  camera: CameraPose | null;
  actors: Record<ActorId, ActorPose | null>;
  faces: Record<ActorId, FaceState>;
  /** La force du tison, de 0 à 1. */
  fire: number;
  /** La réplique en cours, d’un peu avant le premier mot à un peu après le dernier. */
  spoken: Spoken | null;
};

/** En dessous, l’acteur tourne sur place : ce n’est pas une marche. */
const WALK_MIN_SPEED = 0.05;
/** Durée du passage d’un geste au suivant, en secondes. */
const GESTURE_FADE = 0.3;

export function sequenceDuration(sequence: Sequence): number {
  return sequence.shots.reduce((sum, shot) => sum + shot.duration, 0);
}

export function shotStart(sequence: Sequence, index: number): number {
  return sequence.shots.slice(0, index).reduce((sum, shot) => sum + shot.duration, 0);
}

export function evaluateSequence(sequence: Sequence, time: number): SequenceFrame {
  const { shotIndex, local } = locateShot(sequence, time);
  const shot = sequence.shots[shotIndex]!;
  return {
    shotIndex,
    shot,
    local,
    camera: evaluateCamera(shot.camera, local),
    actors: Object.fromEntries(ACTOR_IDS.map((id) => [id, evaluateActor(shot.actors[id], local)])) as Record<
      ActorId,
      ActorPose | null
    >,
    faces: Object.fromEntries(ACTOR_IDS.map((id, index) => [id, evaluateFace(shot.faces[id], local, index)])) as Record<ActorId, FaceState>,
    fire: evaluateFire(shot.fire, local),
    spoken: spokenAt(sequence, time),
  };
}

export function locateShot(sequence: Sequence, time: number): { shotIndex: number; local: number } {
  let start = 0;
  for (let index = 0; index < sequence.shots.length; index += 1) {
    const duration = sequence.shots[index]!.duration;
    if (time < start + duration) return { shotIndex: index, local: Math.max(0, time - start) };
    start += duration;
  }
  const last = sequence.shots.length - 1;
  return { shotIndex: last, local: sequence.shots[last]!.duration };
}

export function evaluateCamera(keys: readonly CameraKey[], local: number): CameraPose | null {
  const segment = segmentAt(keys, local);
  if (!segment) return null;
  const { index, u } = segment;
  const from = keys[index]!;
  const to = keys[index + 1];
  if (!to || u === 0) return poseOf(from);
  if (from.ease === 'spline') {
    const before = keys[index - 1] ?? from;
    const after = keys[index + 2] ?? to;
    return {
      eye: catmullRom(before.eye, from.eye, to.eye, after.eye, u),
      target: catmullRom(before.target, from.target, to.target, after.target, u),
      fov: lerp(from.fov, to.fov, u),
      focus: lerp(from.focus, to.focus, u),
    };
  }
  const eased = ease(from.ease, u);
  return {
    eye: lerp3(from.eye, to.eye, eased),
    target: lerp3(from.target, to.target, eased),
    fov: lerp(from.fov, to.fov, eased),
    focus: lerp(from.focus, to.focus, eased),
  };
}

export function evaluateActor(keys: readonly ActorKey[], local: number): ActorPose | null {
  const segment = segmentAt(keys, local);
  if (!segment) return null;
  const from = keys[segment.index]!;
  const to = keys[segment.index + 1];
  const motion = { distance: distanceAt(keys, local), gestures: gesturesAt(keys, local) };
  // Avant sa première clé, l’acteur attend sur place : il ne marche pas encore.
  if (!to || local < from.t) return { ...still(from), walking: false, speed: 0, ...motion };
  const eased = ease(from.ease, segment.u);
  const speed = segmentSpeed(from, to);
  return {
    x: lerp(from.x, to.x, eased),
    z: lerp(from.z, to.z, eased),
    yaw: from.yaw + wrapAngle(to.yaw - from.yaw) * eased,
    clip: from.clip,
    carry: from.carry,
    walking: speed > WALK_MIN_SPEED,
    speed,
    ...motion,
  };
}

function segmentSpeed(from: ActorKey, to: ActorKey): number {
  return Math.hypot(to.x - from.x, to.z - from.z) / Math.max(to.t - from.t, 1e-6);
}

function distanceAt(keys: readonly ActorKey[], local: number): number {
  let distance = 0;
  for (let index = 0; index < keys.length - 1; index += 1) {
    const from = keys[index]!;
    const to = keys[index + 1]!;
    if (local <= from.t) break;
    const u = local >= to.t ? 1 : (local - from.t) / (to.t - from.t);
    distance += Math.hypot(to.x - from.x, to.z - from.z) * ease(from.ease, u);
  }
  return distance;
}

type GestureRun = { start: number; clip: string; walking: boolean };

/** Deux segments de suite avec le même geste n’en font qu’un : il ne repart pas de zéro à chaque clé. */
function gestureRuns(keys: readonly ActorKey[]): GestureRun[] {
  const runs: GestureRun[] = [];
  const add = (start: number, clip: string, walking: boolean): void => {
    const last = runs.at(-1);
    if (!last || last.clip !== clip || last.walking !== walking) runs.push({ start, clip, walking });
  };
  if (keys[0]!.t > 0) add(0, keys[0]!.clip, false);
  keys.forEach((key, index) => {
    const next = keys[index + 1];
    add(key.t, key.clip, next !== undefined && segmentSpeed(key, next) > WALK_MIN_SPEED);
  });
  return runs;
}

function gesturesAt(keys: readonly ActorKey[], local: number): ActorGesture[] {
  const runs = gestureRuns(keys);
  let index = 0;
  while (index + 1 < runs.length && runs[index + 1]!.start <= local) index += 1;
  const gesture = (run: GestureRun, weight: number): ActorGesture => ({
    clip: run.clip,
    walking: run.walking,
    time: Math.max(0, local - run.start),
    weight,
  });
  const run = runs[index]!;
  const before = runs[index - 1];
  const share = ease('smooth', Math.min(1, Math.max(0, local - run.start) / GESTURE_FADE));
  return before && share < 1 ? [gesture(before, 1 - share), gesture(run, share)] : [gesture(run, 1)];
}

/** Le segment sous le temps donné ; avant la première clé et après la dernière, la plus proche tient. */
function segmentAt(keys: readonly { t: number }[], local: number): { index: number; u: number } | null {
  if (keys.length === 0) return null;
  if (local <= keys[0]!.t) return { index: 0, u: 0 };
  for (let index = 0; index < keys.length - 1; index += 1) {
    const from = keys[index]!.t;
    const to = keys[index + 1]!.t;
    if (local < to) return { index, u: to > from ? (local - from) / (to - from) : 0 };
  }
  return { index: keys.length - 1, u: 0 };
}

function poseOf(key: CameraKey): CameraPose {
  return { eye: key.eye, target: key.target, fov: key.fov, focus: key.focus };
}

function still(key: ActorKey): Pick<ActorPose, 'x' | 'z' | 'yaw' | 'clip' | 'carry'> {
  return { x: key.x, z: key.z, yaw: key.yaw, clip: key.clip, carry: key.carry };
}

function ease(kind: Ease, u: number): number {
  return kind === 'smooth' ? u * u * (3 - 2 * u) : u;
}

function lerp(a: number, b: number, u: number): number {
  return a + (b - a) * u;
}

function lerp3(a: Vec3, b: Vec3, u: number): Vec3 {
  return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
}

function catmullRom(p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, u: number): Vec3 {
  const u2 = u * u;
  const u3 = u2 * u;
  const axis = (i: 0 | 1 | 2): number =>
    0.5 *
    (2 * p1[i] +
      (p2[i] - p0[i]) * u +
      (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * u2 +
      (3 * p1[i] - p0[i] - 3 * p2[i] + p3[i]) * u3);
  return [axis(0), axis(1), axis(2)];
}

function wrapAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}
