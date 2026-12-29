import { pointInTriangleXZ, type TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import type { InhabitantPoint } from './inhabitantSeparation';
import { findMeshTriangleAtXZ } from './navSpatialGrid';

const EDGE_NUDGE = 1e-4;

export function restoreInhabitantPlacements(
  mesh: TriangleNavMesh,
  placements: readonly InhabitantPoint[]
): InhabitantPoint[] {
  return placements.map((placement) => restorePlacement(mesh, placement));
}

function restorePlacement(mesh: TriangleNavMesh, placement: InhabitantPoint): InhabitantPoint {
  if (findMeshTriangleAtXZ(mesh, placement.x, placement.z) >= 0) {
    return { x: placement.x, z: placement.z };
  }

  const nearest = nearestNavMeshPoint(mesh, placement.x, placement.z);
  return nearest ?? { x: placement.x, z: placement.z };
}

function nearestNavMeshPoint(
  mesh: TriangleNavMesh,
  x: number,
  z: number
): InhabitantPoint | null {
  let best: InhabitantPoint | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  let bestTriangle = -1;

  for (let triangle = 0; triangle < mesh.triangleCount; triangle += 1) {
    const candidate = closestPointOnTriangle(mesh, triangle, x, z);
    const distance = Math.hypot(candidate.x - x, candidate.z - z);
    if (distance >= bestDistance) continue;
    bestDistance = distance;
    best = candidate;
    bestTriangle = triangle;
  }

  if (!best || bestTriangle < 0) return null;
  if (findMeshTriangleAtXZ(mesh, best.x, best.z) >= 0) return best;
  return nudgeInsideTriangle(mesh, bestTriangle, best);
}

function closestPointOnTriangle(
  mesh: TriangleNavMesh,
  triangle: number,
  x: number,
  z: number
): InhabitantPoint {
  const corners = triangleCorners(mesh, triangle);
  if (pointInTriangleXZ(x, z, corners.ax, corners.az, corners.bx, corners.bz, corners.cx, corners.cz)) {
    return { x, z };
  }

  const ab = closestOnSegment(x, z, corners.ax, corners.az, corners.bx, corners.bz);
  const bc = closestOnSegment(x, z, corners.bx, corners.bz, corners.cx, corners.cz);
  const ca = closestOnSegment(x, z, corners.cx, corners.cz, corners.ax, corners.az);
  return nearestOf(x, z, ab, bc, ca);
}

function nudgeInsideTriangle(
  mesh: TriangleNavMesh,
  triangle: number,
  point: InhabitantPoint
): InhabitantPoint {
  const centre = mesh.getTriangleCenter(triangle);
  const dx = centre[0]! - point.x;
  const dz = centre[2]! - point.z;
  const length = Math.hypot(dx, dz);
  if (length < 1e-8) return { x: centre[0]!, z: centre[2]! };
  return {
    x: point.x + (dx / length) * EDGE_NUDGE,
    z: point.z + (dz / length) * EDGE_NUDGE,
  };
}

function triangleCorners(mesh: TriangleNavMesh, triangle: number) {
  const ia = mesh.indices[triangle * 3]! * 3;
  const ib = mesh.indices[triangle * 3 + 1]! * 3;
  const ic = mesh.indices[triangle * 3 + 2]! * 3;
  return {
    ax: mesh.vertices[ia]!,
    az: mesh.vertices[ia + 2]!,
    bx: mesh.vertices[ib]!,
    bz: mesh.vertices[ib + 2]!,
    cx: mesh.vertices[ic]!,
    cz: mesh.vertices[ic + 2]!,
  };
}

function closestOnSegment(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): InhabitantPoint {
  const dx = bx - ax;
  const dz = bz - az;
  const lengthSq = dx * dx + dz * dz;
  if (lengthSq < 1e-12) return { x: ax, z: az };
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lengthSq));
  return { x: ax + dx * t, z: az + dz * t };
}

function nearestOf(
  x: number,
  z: number,
  a: InhabitantPoint,
  b: InhabitantPoint,
  c: InhabitantPoint
): InhabitantPoint {
  const da = Math.hypot(a.x - x, a.z - z);
  const db = Math.hypot(b.x - x, b.z - z);
  const dc = Math.hypot(c.x - x, c.z - z);
  if (da <= db && da <= dc) return a;
  if (db <= dc) return b;
  return c;
}
