import { TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import { pickWanderDestination } from './inhabitantWander';
import { findMeshTriangleAtXZ } from './navSpatialGrid';
import { filletNavPath, smoothNavPath, type NavPathPoint, type NavTriangleFilter } from './navPath';
import { findNavRoute } from './navRouteSearch';
import {
  PATH_CLEARANCE,
  distancePointToPath,
  pathClearsReserved,
  pointClearsReserved,
} from './pathClearance';

export type CampNavPlan = {
  destination: NavPathPoint | null;
  path: NavPathPoint[];
};

const PLAN_ATTEMPTS = 6;

export function createCampNavMesh(
  vertices: Float32Array | number[],
  indices: Uint32Array | number[]
): TriangleNavMesh {
  return new TriangleNavMesh(vertices, indices);
}

export function planCampRoute(
  mesh: TriangleNavMesh,
  start: NavPathPoint,
  destination: NavPathPoint | null,
  random: () => number = Math.random,
  reserved: ReadonlyArray<ReadonlyArray<ArrayLike<number>>> = []
): CampNavPlan {
  const from = snapToMesh(mesh, start[0], start[1], start[2]);
  if (!from) {
    return { destination, path: [] };
  }

  const isOpen =
    reserved.length > 0 ? openAroundReserved(mesh, reserved, from, destination) : undefined;

  for (let attempt = 0; attempt < PLAN_ATTEMPTS; attempt += 1) {
    const goal = destination ?? pickClearDestination(mesh, from, random, reserved);
    if (!goal) {
      return { destination: null, path: [] };
    }
    const path = routeBetween(mesh, from, goal, isOpen);
    if (path.length > 1 && pathClearsReserved(path, reserved)) {
      return { destination: goal, path };
    }
    if (destination) {
      const fallback = isOpen ? routeBetween(mesh, from, goal) : path;
      return { destination: goal, path: fallback.length > 1 ? fallback : [] };
    }
  }

  return { destination: null, path: [] };
}

function routeBetween(
  mesh: TriangleNavMesh,
  from: NavPathPoint,
  goal: NavPathPoint,
  isOpen?: NavTriangleFilter
): NavPathPoint[] {
  const raw = isOpen ? findNavRoute(mesh, from, goal, isOpen) : mesh.findPath(from, goal);
  return filletNavPath(mesh, smoothNavPath(mesh, raw, isOpen), isOpen);
}

function pickClearDestination(
  mesh: TriangleNavMesh,
  from: NavPathPoint,
  random: () => number,
  reserved: ReadonlyArray<ReadonlyArray<ArrayLike<number>>>
): NavPathPoint | null {
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const candidate = pickWanderDestination(mesh, from[0], from[2], random);
    if (!candidate) return null;
    if (pointClearsReserved(candidate, reserved)) return candidate;
  }
  return null;
}

function openAroundReserved(
  mesh: TriangleNavMesh,
  reserved: ReadonlyArray<ReadonlyArray<ArrayLike<number>>>,
  start: NavPathPoint,
  destination: NavPathPoint | null
): NavTriangleFilter {
  const startTriangle = findMeshTriangleAtXZ(mesh, start[0], start[2]);
  const goalTriangle = destination ? findMeshTriangleAtXZ(mesh, destination[0], destination[2]) : -1;
  const gapTo = (point: ArrayLike<number>): number =>
    reserved.reduce(
      (best, path) => Math.min(best, distancePointToPath(point, path)),
      Number.POSITIVE_INFINITY
    );
  const startGap = gapTo(start);
  const known = new Int8Array(mesh.triangleCount);

  return (triangle) => {
    if (triangle === startTriangle || triangle === goalTriangle) return true;
    if (known[triangle] !== 0) return known[triangle] === 1;
    const centre = mesh.getTriangleCenter(triangle);
    const nearStart = Math.hypot(centre[0]! - start[0], centre[2]! - start[2]) <= PATH_CLEARANCE;
    const gap = nearStart ? 0 : gapTo(centre);
    const open = nearStart || gap >= PATH_CLEARANCE || gap + 1e-3 >= startGap;
    known[triangle] = open ? 1 : -1;
    return open;
  };
}

function snapToMesh(
  mesh: TriangleNavMesh,
  x: number,
  y: number,
  z: number
): NavPathPoint | null {
  if (findMeshTriangleAtXZ(mesh, x, z) >= 0) return [x, y, z];
  let best: NavPathPoint | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (let index = 0; index < mesh.triangleCount; index += 1) {
    const center = mesh.getTriangleCenter(index);
    const distance = Math.hypot(center[0]! - x, center[2]! - z);
    if (distance >= bestDistance) continue;
    bestDistance = distance;
    best = [center[0]!, center[1]!, center[2]!];
  }
  return best;
}
