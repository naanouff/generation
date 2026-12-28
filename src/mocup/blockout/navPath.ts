import { type TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import { findMeshTriangleAtXZ } from './navSpatialGrid';

export const PATH_SIGHT_STEP = 0.15;
export const PATH_SHARP_TURN = 0.35;
export const PATH_FILLET_RADIUS = 0.85;
export const PATH_FILLET_STEP = 0.18;

export type NavPathPoint = [number, number, number];
export type NavPathInput = ArrayLike<number>;
export type NavTriangleFilter = (triangle: number) => boolean;

export function smoothNavPath(
  mesh: TriangleNavMesh,
  path: ReadonlyArray<NavPathInput>,
  isOpen?: NavTriangleFilter
): NavPathPoint[] {
  if (path.length <= 2) {
    return path.map((point) => [point[0], point[1], point[2]]);
  }

  const smoothed: NavPathPoint[] = [[path[0]![0], path[0]![1], path[0]![2]]];
  let anchor = 0;
  while (anchor < path.length - 1) {
    let farthest = anchor + 1;
    for (let index = path.length - 1; index > anchor; index -= 1) {
      if (hasNavLineOfSight(mesh, path[anchor]!, path[index]!, isOpen)) {
        farthest = index;
        break;
      }
    }
    const next = path[farthest]!;
    smoothed.push([next[0], next[1], next[2]]);
    anchor = farthest;
  }
  return smoothed;
}

export function filletNavPath(
  mesh: TriangleNavMesh,
  path: ReadonlyArray<NavPathInput>,
  isOpen?: NavTriangleFilter
): NavPathPoint[] {
  if (path.length <= 2) {
    return path.map((point) => [point[0], point[1], point[2]]);
  }

  const curved: NavPathPoint[] = [[path[0]![0], path[0]![1], path[0]![2]]];
  for (let index = 1; index < path.length - 1; index += 1) {
    const previous = path[index - 1]!;
    const current = path[index]!;
    const next = path[index + 1]!;
    const fillet = cornerFillet(mesh, previous, current, next, isOpen);
    if (!fillet) {
      curved.push([current[0], current[1], current[2]]);
      continue;
    }
    for (const point of fillet) curved.push(point);
  }
  const last = path[path.length - 1]!;
  curved.push([last[0], last[1], last[2]]);
  return curved;
}

export function countSharpTurns(
  path: ReadonlyArray<NavPathInput>,
  threshold = PATH_SHARP_TURN
): number {
  let turns = 0;
  let previous: number | null = null;
  for (let index = 1; index < path.length; index += 1) {
    const dx = path[index]![0] - path[index - 1]![0];
    const dz = path[index]![2] - path[index - 1]![2];
    if (Math.hypot(dx, dz) < 1e-5) continue;
    const yaw = Math.atan2(dx, dz);
    if (previous !== null && Math.abs(wrapAngle(yaw - previous)) > threshold) {
      turns += 1;
    }
    previous = yaw;
  }
  return turns;
}

export function hasNavLineOfSight(
  mesh: TriangleNavMesh,
  from: NavPathInput,
  to: NavPathInput,
  isOpen?: NavTriangleFilter
): boolean {
  const distance = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const steps = Math.max(1, Math.ceil(distance / PATH_SIGHT_STEP));
  for (let step = 0; step <= steps; step += 1) {
    const t = step / steps;
    const x = from[0] + (to[0] - from[0]) * t;
    const z = from[2] + (to[2] - from[2]) * t;
    if (!isOpenAt(mesh, x, z, isOpen)) return false;
  }
  return true;
}

function cornerFillet(
  mesh: TriangleNavMesh,
  previous: NavPathInput,
  current: NavPathInput,
  next: NavPathInput,
  isOpen?: NavTriangleFilter
): NavPathPoint[] | null {
  const inX = current[0] - previous[0];
  const inZ = current[2] - previous[2];
  const outX = next[0] - current[0];
  const outZ = next[2] - current[2];
  const inLen = Math.hypot(inX, inZ);
  const outLen = Math.hypot(outX, outZ);
  if (inLen < 1e-4 || outLen < 1e-4) return null;

  const cut = Math.min(PATH_FILLET_RADIUS, inLen * 0.45, outLen * 0.45);
  if (cut < 0.12) return null;

  const start: NavPathPoint = [
    current[0] - (inX / inLen) * cut,
    current[1],
    current[2] - (inZ / inLen) * cut,
  ];
  const end: NavPathPoint = [
    current[0] + (outX / outLen) * cut,
    current[1],
    current[2] + (outZ / outLen) * cut,
  ];
  const samples = Math.max(4, Math.ceil((cut * 2) / PATH_FILLET_STEP));
  const points: NavPathPoint[] = [];
  for (let step = 0; step <= samples; step += 1) {
    const t = step / samples;
    const point = quadraticPoint(start, current, end, t);
    if (!isOpenAt(mesh, point[0], point[2], isOpen)) return null;
    points.push(point);
  }
  return points;
}

function isOpenAt(
  mesh: TriangleNavMesh,
  x: number,
  z: number,
  isOpen?: NavTriangleFilter
): boolean {
  const triangle = findMeshTriangleAtXZ(mesh, x, z);
  return triangle >= 0 && (!isOpen || isOpen(triangle));
}

function quadraticPoint(
  start: NavPathInput,
  control: NavPathInput,
  end: NavPathInput,
  t: number
): NavPathPoint {
  const u = 1 - t;
  return [
    u * u * start[0] + 2 * u * t * control[0] + t * t * end[0],
    u * u * start[1] + 2 * u * t * control[1] + t * t * end[1],
    u * u * start[2] + 2 * u * t * control[2] + t * t * end[2],
  ];
}

export function wrapAngle(angle: number): number {
  let wrapped = angle;
  while (wrapped > Math.PI) wrapped -= Math.PI * 2;
  while (wrapped < -Math.PI) wrapped += Math.PI * 2;
  return wrapped;
}

export function lookAheadPoint(
  position: NavPathInput,
  path: ReadonlyArray<NavPathInput>,
  pathIndex: number,
  distance: number
): NavPathPoint | null {
  if (pathIndex >= path.length) return null;
  let remaining = distance;
  let fromX = position[0];
  let fromZ = position[2];
  for (let index = pathIndex; index < path.length; index += 1) {
    const point = path[index]!;
    const dx = point[0] - fromX;
    const dz = point[2] - fromZ;
    const segment = Math.hypot(dx, dz);
    if (segment >= remaining && segment > 1e-5) {
      const t = remaining / segment;
      return [fromX + dx * t, point[1], fromZ + dz * t];
    }
    remaining -= segment;
    fromX = point[0];
    fromZ = point[2];
  }
  const last = path[path.length - 1]!;
  return [last[0], last[1], last[2]];
}
