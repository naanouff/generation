import { AGENT_SEPARATION } from './inhabitantSeparation';

export const PATH_CLEARANCE = AGENT_SEPARATION;

export function minDistanceBetweenPaths(
  left: ReadonlyArray<ArrayLike<number>>,
  right: ReadonlyArray<ArrayLike<number>>
): number {
  if (left.length === 0 || right.length === 0) return Number.POSITIVE_INFINITY;
  if (left.length === 1 && right.length === 1) {
    return pointDistance(left[0]!, right[0]!);
  }

  let best = Number.POSITIVE_INFINITY;
  for (const segment of pathSegments(left)) {
    for (const other of pathSegments(right)) {
      best = Math.min(best, segmentDistance(segment[0], segment[1], other[0], other[1]));
    }
  }
  return best;
}

export function pathClearsReserved(
  path: ReadonlyArray<ArrayLike<number>>,
  reserved: ReadonlyArray<ReadonlyArray<ArrayLike<number>>>,
  clearance = PATH_CLEARANCE
): boolean {
  if (path.length === 0) return true;
  const start = path[0]!;

  for (const other of reserved) {
    if (other.length === 0) continue;
    const startDistance = distancePointToPath(start, other);
    let cleared = startDistance >= clearance;

    for (let index = 1; index < path.length; index += 1) {
      const distance = distancePointToPath(path[index]!, other);
      if (cleared) {
        if (distance < clearance) return false;
        continue;
      }
      if (distance + 1e-3 < startDistance) return false;
      if (distance >= clearance) cleared = true;
    }

    if (!cleared) return false;
  }

  return true;
}

export function pointClearsReserved(
  point: ArrayLike<number>,
  reserved: ReadonlyArray<ReadonlyArray<ArrayLike<number>>>,
  clearance = PATH_CLEARANCE
): boolean {
  return pathClearsReserved([point], reserved, clearance);
}

export function distancePointToPath(point: ArrayLike<number>, path: ReadonlyArray<ArrayLike<number>>): number {
  return minDistanceBetweenPaths([point], path);
}

function pathSegments(
  path: ReadonlyArray<ArrayLike<number>>
): Array<[ArrayLike<number>, ArrayLike<number>]> {
  if (path.length === 1) return [[path[0]!, path[0]!]];
  const segments: Array<[ArrayLike<number>, ArrayLike<number>]> = [];
  for (let index = 1; index < path.length; index += 1) {
    segments.push([path[index - 1]!, path[index]!]);
  }
  return segments;
}

function segmentDistance(
  a0: ArrayLike<number>,
  a1: ArrayLike<number>,
  b0: ArrayLike<number>,
  b1: ArrayLike<number>
): number {
  const closest = closestPointsOnSegments(a0, a1, b0, b1);
  return Math.hypot(closest[0] - closest[2], closest[1] - closest[3]);
}

function closestPointsOnSegments(
  a0: ArrayLike<number>,
  a1: ArrayLike<number>,
  b0: ArrayLike<number>,
  b1: ArrayLike<number>
): [number, number, number, number] {
  const ax = a1[0]! - a0[0]!;
  const az = a1[2]! - a0[2]!;
  const bx = b1[0]! - b0[0]!;
  const bz = b1[2]! - b0[2]!;
  const rx = a0[0]! - b0[0]!;
  const rz = a0[2]! - b0[2]!;
  const aLen = ax * ax + az * az;
  const bLen = bx * bx + bz * bz;
  const ab = ax * bx + az * bz;
  const ar = ax * rx + az * rz;
  const br = bx * rx + bz * rz;

  let s = 0;
  let t = 0;
  const denom = aLen * bLen - ab * ab;
  if (aLen < 1e-12 && bLen < 1e-12) {
    return [a0[0]!, a0[2]!, b0[0]!, b0[2]!];
  }
  if (aLen < 1e-12) {
    t = clamp(br / bLen, 0, 1);
  } else if (bLen < 1e-12) {
    s = clamp(-ar / aLen, 0, 1);
  } else {
    if (denom > 1e-12) s = clamp((ab * br - ar * bLen) / denom, 0, 1);
    t = (ab * s + br) / bLen;
    if (t < 0) {
      t = 0;
      s = clamp(-ar / aLen, 0, 1);
    } else if (t > 1) {
      t = 1;
      s = clamp((ab - ar) / aLen, 0, 1);
    }
  }

  return [a0[0]! + ax * s, a0[2]! + az * s, b0[0]! + bx * t, b0[2]! + bz * t];
}

function pointDistance(a: ArrayLike<number>, b: ArrayLike<number>): number {
  return Math.hypot(a[0]! - b[0]!, a[2]! - b[2]!);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
