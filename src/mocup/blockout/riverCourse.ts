import { RIVER_SPLINE } from '../layout';

export function densifyRiverPath(
  points: readonly { x: number; z: number }[],
  samplesPerSegment: number
): { x: number; z: number }[] {
  if (points.length < 2) return points.map((point) => ({ x: point.x, z: point.z }));

  const path: { x: number; z: number }[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    for (let sample = 0; sample < samplesPerSegment; sample += 1) {
      path.push(catmullRom(p0, p1, p2, p3, sample / samplesPerSegment));
    }
  }
  const last = points[points.length - 1];
  path.push({ x: last.x, z: last.z });
  return path;
}

/** Le lit tel qu’on le voit : la courbe qui passe par les points du tracé, sans angle aux coudes. */
export const RIVER_COURSE: readonly { x: number; z: number }[] = densifyRiverPath(RIVER_SPLINE, 16);

/** Mètres parcourus depuis la source, à chaque point de la courbe. */
export const RIVER_COURSE_METERS: readonly number[] = RIVER_COURSE.reduce<number[]>((meters, point, index) => {
  const before = RIVER_COURSE[index - 1];
  meters.push(before ? meters[index - 1]! + Math.hypot(point.x - before.x, point.z - before.z) : 0);
  return meters;
}, []);

export type RiverBend = {
  /** Le coude, puis le bloc posé à l’extérieur, là où l’eau écume. */
  bend: { x: number; z: number };
  x: number;
  z: number;
  height: number;
  /** Sens du courant dans le coude. */
  flow: { x: number; z: number };
};

const SHARP_BEND_RAD = (15 * Math.PI) / 180;
const BEND_OUTSIDE_OFFSET = 2.35;

/** Les coudes francs du tracé, de l’amont vers l’aval. */
export function riverBends(points: readonly { x: number; z: number }[]): RiverBend[] {
  const bends: RiverBend[] = [];
  for (let i = 1; i < points.length - 1; i += 1) {
    const [prev, bend, next] = [points[i - 1]!, points[i]!, points[i + 1]!];
    const into = direction(prev, bend);
    const out = direction(bend, next);
    const angle = Math.acos(Math.max(-1, Math.min(1, into.x * out.x + into.z * out.z)));
    if (angle < SHARP_BEND_RAD) continue;

    const side = into.x * out.z - into.z * out.x < 0 ? -1 : 1;
    const along = direction({ x: 0, z: 0 }, { x: into.x + out.x, z: into.z + out.z });
    bends.push({
      bend,
      x: bend.x + side * along.z * BEND_OUTSIDE_OFFSET,
      z: bend.z - side * along.x * BEND_OUTSIDE_OFFSET,
      height: 0.56 + hash(bend.x + 1.7, bend.z - 0.8) * 0.4,
      flow: direction(prev, next),
    });
  }
  return bends;
}

/** Un hasard qui ne dépend que du lieu. */
export function hash(x: number, z: number): number {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return value - Math.floor(value);
}

function direction(from: { x: number; z: number }, to: { x: number; z: number }): { x: number; z: number } {
  const [x, z] = [to.x - from.x, to.z - from.z];
  const length = Math.hypot(x, z) || 1;
  return { x: x / length, z: z / length };
}

function catmullRom(
  p0: { x: number; z: number },
  p1: { x: number; z: number },
  p2: { x: number; z: number },
  p3: { x: number; z: number },
  t: number
): { x: number; z: number } {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    z: 0.5 * (2 * p1.z + (-p0.z + p2.z) * t + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 + (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3),
  };
}
