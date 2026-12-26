import { TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import { pickWanderDestination } from './inhabitantWander';
import { filletNavPath, smoothNavPath, type NavPathPoint } from './navPath';

export type CampNavPlan = {
  destination: NavPathPoint | null;
  path: NavPathPoint[];
};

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
  random: () => number = Math.random
): CampNavPlan {
  const from = snapToMesh(mesh, start[0], start[1], start[2]);
  const goal = destination ?? (from ? pickWanderDestination(mesh, from[0], from[2], random) : null);
  if (!from || !goal) {
    return { destination: goal, path: [] };
  }

  const raw = mesh.findPath(from, goal);
  const path = filletNavPath(mesh, smoothNavPath(mesh, raw));
  return { destination: goal, path };
}

function snapToMesh(
  mesh: TriangleNavMesh,
  x: number,
  y: number,
  z: number
): NavPathPoint | null {
  if (mesh.findTriangleContainingXZ(x, z) >= 0) return [x, y, z];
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
