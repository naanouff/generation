import { RIVER, RIVER_FORD } from '../layout';
import { hash, RIVER_COURSE, RIVER_COURSE_METERS } from './riverCourse';

/** Où nage un poisson, son cap et son allure en mètres par seconde. Quand il saute, sa hauteur et son inclinaison. */
export type FishSwim = { x: number; z: number; yaw: number; speed: number; rise: number; pitch: number };

export const RIVER_FISH_COUNT = 8;
/** Du museau à la queue, en mètres. */
export const FISH_LENGTH = 0.55;
/** Le dos frôle la surface : plus bas, l’eau le cacherait, et le lit n’est pas loin. */
export const FISH_DEPTH = 0.14;

/** Longueur de rivière que chacun parcourt, de part et d’autre de son coin. */
const BEAT = 2.6;
/** Écart au milieu du lit : il reste de l’eau entre lui et la berge. */
const DRIFT = RIVER.waterHalfWidth - 1.05;
const TURNS_PER_SECOND = 0.03;
const ENDS = 5;
/** Un saut hors de l’eau de temps en temps : de loin, c’est lui qui montre la rivière vivante. */
const LEAP = { every: 24, seconds: 0.9, height: 0.62, pitch: 0.95 };

const COURSE_LENGTH = RIVER_COURSE_METERS[RIVER_COURSE_METERS.length - 1]!;
const FORD_AT = courseMetersNear(RIVER_FORD.x, RIVER_FORD.z);
const HOMES = fishHomes();

/** Chacun tourne en rond, étiré le long du courant : il remonte d’un côté et se laisse porter de l’autre. */
export function fishSwim(index: number, seconds: number): FishSwim {
  const here = swimPoint(index, seconds);
  const next = swimPoint(index, seconds + 0.05);
  const [dx, dz] = [next.x - here.x, next.z - here.z];
  return { ...here, yaw: Math.atan2(dx, dz), speed: Math.hypot(dx, dz) / 0.05, ...leap(index, seconds) };
}

function leap(index: number, seconds: number): { rise: number; pitch: number } {
  const own = hash(index + 0.5, 9.7);
  const every = LEAP.every * (0.8 + own * 0.6);
  const share = ((seconds + index * 3.7 + own * 5) % every) / LEAP.seconds;
  if (share >= 1) return { rise: 0, pitch: 0 };
  return { rise: Math.sin(share * Math.PI) * LEAP.height, pitch: Math.cos(share * Math.PI) * LEAP.pitch };
}

function swimPoint(index: number, seconds: number): { x: number; z: number } {
  const own = hash(index + 0.5, 3.1);
  const way = index % 2 === 0 ? 1 : -1;
  const turn = (seconds * TURNS_PER_SECOND * (0.8 + own * 0.5) + own) * Math.PI * 2 * way;
  const wander = Math.sin(seconds * 0.31 + own * 40) * 0.08;
  return riverPoint(HOMES[index]! + Math.cos(turn) * BEAT, Math.sin(turn) * (DRIFT - 0.1) + wander);
}

/** Un coin pour chacun, réparti sur la rivière, loin des deux bouts et du gué où l’eau manque. */
function fishHomes(): number[] {
  const margin = ENDS + BEAT;
  const shoal = RIVER_FORD.halfLength + 1.2 + BEAT;
  const before = FORD_AT - shoal - margin;
  const after = COURSE_LENGTH - margin - (FORD_AT + shoal);
  return Array.from({ length: RIVER_FISH_COUNT }, (_, index) => {
    const at = ((index + 0.5) / RIVER_FISH_COUNT) * (before + after);
    return at < before ? margin + at : FORD_AT + shoal + (at - before);
  });
}

function riverPoint(meters: number, across: number): { x: number; z: number } {
  const next = Math.min(RIVER_COURSE.length - 1, Math.max(1, RIVER_COURSE_METERS.findIndex((at) => at >= meters)));
  const [a, b] = [RIVER_COURSE[next - 1]!, RIVER_COURSE[next]!];
  const [from, to] = [RIVER_COURSE_METERS[next - 1]!, RIVER_COURSE_METERS[next]!];
  const share = (meters - from) / (to - from);
  const [before, after] = [flowAt(next - 1), flowAt(next)];
  const flowX = before.x + (after.x - before.x) * share;
  const flowZ = before.z + (after.z - before.z) * share;
  return { x: a.x + (b.x - a.x) * share + flowZ * across, z: a.z + (b.z - a.z) * share - flowX * across };
}

/** Sens du courant à un point de la courbe, pris sur ses voisins : le poisson file sans à-coup d’un segment à l’autre. */
function flowAt(index: number): { x: number; z: number } {
  const before = RIVER_COURSE[Math.max(0, index - 1)]!;
  const after = RIVER_COURSE[Math.min(RIVER_COURSE.length - 1, index + 1)]!;
  const length = Math.hypot(after.x - before.x, after.z - before.z);
  return { x: (after.x - before.x) / length, z: (after.z - before.z) / length };
}

function courseMetersNear(x: number, z: number): number {
  let best = 0;
  RIVER_COURSE.forEach((point, index) => {
    const closest = RIVER_COURSE[best]!;
    if (Math.hypot(point.x - x, point.z - z) < Math.hypot(closest.x - x, closest.z - z)) best = index;
  });
  return RIVER_COURSE_METERS[best]!;
}
