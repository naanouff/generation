import type { TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import type { NavPathPoint, NavTriangleFilter } from './navPath';
import { findMeshTriangleAtXZ } from './navSpatialGrid';

export function findNavRoute(
  mesh: TriangleNavMesh,
  from: NavPathPoint,
  goal: NavPathPoint,
  isOpen?: NavTriangleFilter
): NavPathPoint[] {
  const startTriangle = findMeshTriangleAtXZ(mesh, from[0], from[2]);
  const goalTriangle = findMeshTriangleAtXZ(mesh, goal[0], goal[2]);
  if (startTriangle < 0 || goalTriangle < 0) return [];

  const costs = new Float32Array(mesh.triangleCount).fill(Number.POSITIVE_INFINITY);
  const previous = new Int32Array(mesh.triangleCount).fill(-1);
  const closed = new Uint8Array(mesh.triangleCount);
  const open = createTriangleHeap();
  costs[startTriangle] = 0;
  open.push(startTriangle, centreDistance(mesh, startTriangle, goalTriangle));

  for (let triangle = open.pop(); triangle >= 0; triangle = open.pop()) {
    if (triangle === goalTriangle) return routePoints(mesh, previous, goalTriangle, from, goal);
    if (closed[triangle]) continue;
    closed[triangle] = 1;
    for (const next of mesh.neighbors[triangle]!) {
      if (closed[next] || (isOpen && !isOpen(next))) continue;
      const cost = costs[triangle]! + centreDistance(mesh, triangle, next);
      if (cost >= costs[next]!) continue;
      costs[next] = cost;
      previous[next] = triangle;
      open.push(next, cost + centreDistance(mesh, next, goalTriangle));
    }
  }
  return [];
}

function routePoints(
  mesh: TriangleNavMesh,
  previous: Int32Array,
  goalTriangle: number,
  from: NavPathPoint,
  goal: NavPathPoint
): NavPathPoint[] {
  const middle: NavPathPoint[] = [];
  for (let triangle = previous[goalTriangle]!; triangle >= 0; triangle = previous[triangle]!) {
    if (previous[triangle]! < 0) break;
    const centre = mesh.getTriangleCenter(triangle);
    middle.push([centre[0]!, centre[1]!, centre[2]!]);
  }
  return [[...from], ...middle.reverse(), [...goal]];
}

function centreDistance(mesh: TriangleNavMesh, left: number, right: number): number {
  const a = mesh.getTriangleCenter(left);
  const b = mesh.getTriangleCenter(right);
  return Math.hypot(a[0]! - b[0]!, a[2]! - b[2]!);
}

function createTriangleHeap(): { push: (triangle: number, key: number) => void; pop: () => number } {
  const triangles: number[] = [];
  const keys: number[] = [];
  const swap = (left: number, right: number): void => {
    [triangles[left], triangles[right]] = [triangles[right]!, triangles[left]!];
    [keys[left], keys[right]] = [keys[right]!, keys[left]!];
  };
  return {
    push(triangle, key) {
      let index = triangles.push(triangle) - 1;
      keys.push(key);
      while (index > 0) {
        const parent = (index - 1) >> 1;
        if (keys[parent]! <= keys[index]!) break;
        swap(index, parent);
        index = parent;
      }
    },
    pop() {
      if (triangles.length === 0) return -1;
      swap(0, triangles.length - 1);
      const top = triangles.pop()!;
      keys.pop();
      for (let index = 0; ; ) {
        const left = index * 2 + 1;
        const right = left + 1;
        let best = index;
        if (left < keys.length && keys[left]! < keys[best]!) best = left;
        if (right < keys.length && keys[right]! < keys[best]!) best = right;
        if (best === index) return top;
        swap(index, best);
        index = best;
      }
    },
  };
}
