import { TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import { pickWanderDestination } from './inhabitantWander';
import { findMeshTriangleAtXZ } from './navSpatialGrid';
import { filletNavPath, smoothNavPath, type NavPathPoint } from './navPath';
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

const PLAN_ATTEMPTS = 16;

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

  const routeMesh = reserved.length > 0 ? meshAvoidingReserved(mesh, reserved, from, destination) : mesh;

  for (let attempt = 0; attempt < PLAN_ATTEMPTS; attempt += 1) {
    const goal = destination ?? pickClearDestination(routeMesh, from, random, reserved);
    if (!goal) {
      return { destination: null, path: [] };
    }
    const raw = routeMesh.findPath(from, goal);
    const path = filletNavPath(routeMesh, smoothNavPath(routeMesh, raw));
    if (path.length > 1 && pathClearsReserved(path, reserved)) {
      return { destination: goal, path };
    }
    if (destination) {
      const fallbackRaw = mesh.findPath(from, goal);
      const fallback = filletNavPath(mesh, smoothNavPath(mesh, fallbackRaw));
      if (fallback.length > 1) return { destination: goal, path: fallback };
      return { destination: goal, path: [] };
    }
  }

  return { destination: null, path: [] };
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

function meshAvoidingReserved(
  mesh: TriangleNavMesh,
  reserved: ReadonlyArray<ReadonlyArray<ArrayLike<number>>>,
  start: NavPathPoint,
  destination: NavPathPoint | null
): TriangleNavMesh {
  const startTriangle = findMeshTriangleAtXZ(mesh, start[0], start[2]);
  const goalTriangle = destination ? findMeshTriangleAtXZ(mesh, destination[0], destination[2]) : -1;
  const startGap = reserved.reduce(
    (best, path) => Math.min(best, distancePointToPath(start, path)),
    Number.POSITIVE_INFINITY
  );
  const indices: number[] = [];

  for (let triangle = 0; triangle < mesh.triangleCount; triangle += 1) {
    if (triangle === startTriangle || triangle === goalTriangle) {
      pushTriangle(indices, mesh, triangle);
      continue;
    }
    const centre = mesh.getTriangleCenter(triangle);
    const nearStart = Math.hypot(centre[0]! - start[0], centre[2]! - start[2]) <= PATH_CLEARANCE;
    const gap = reserved.reduce(
      (best, path) => Math.min(best, distancePointToPath(centre, path)),
      Number.POSITIVE_INFINITY
    );
    if (nearStart || gap >= PATH_CLEARANCE || gap + 1e-3 >= startGap) {
      pushTriangle(indices, mesh, triangle);
    }
  }

  if (indices.length < 3) {
    return mesh;
  }
  return new TriangleNavMesh(mesh.vertices, indices);
}

function pushTriangle(indices: number[], mesh: TriangleNavMesh, triangle: number): void {
  indices.push(
    mesh.indices[triangle * 3]!,
    mesh.indices[triangle * 3 + 1]!,
    mesh.indices[triangle * 3 + 2]!
  );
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
