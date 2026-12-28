import { TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import { describe, expect, it } from 'vitest';
import { CAMP } from '../src/mocup/layout';
import { restoreInhabitantPlacements } from '../src/mocup/blockout/inhabitantPlacementGuard';
import { bakeValley } from '../src/mocup/blockout/valleyHeight';
import { CAMP_NAV_STEP, bakeCampNavMesh } from '../src/mocup/blockout/valleyNavMesh';
import { SETTLED_SPOTS, createSettledColony } from './support/settledCamp';

describe('inhabitant placement guard', () => {
  it('leaves an inhabitant already on a valid camp cell where they stand', () => {
    const mesh = campMesh();
    const pose = SETTLED_SPOTS[0]!;

    const restored = restoreInhabitantPlacements(mesh, [{ x: pose.x, z: pose.z }]);

    expect(restored[0]).toEqual({ x: pose.x, z: pose.z });
    expect(mesh.findTriangleContainingXZ(restored[0]!.x, restored[0]!.z)).toBeGreaterThanOrEqual(0);
  });

  it('restores an inhabitant pushed into the hearth onto the nearest valid cell', () => {
    const mesh = campMesh();
    const pushed = { x: CAMP.fire.x, z: CAMP.fire.z };

    expect(mesh.findTriangleContainingXZ(pushed.x, pushed.z)).toBe(-1);

    const restored = restoreInhabitantPlacements(mesh, [pushed])[0]!;

    expect(mesh.findTriangleContainingXZ(restored.x, restored.z)).toBeGreaterThanOrEqual(0);
    expect(distance(pushed, restored)).toBeLessThanOrEqual(nearestMeshDistance(mesh, pushed) + 1e-4);
  });

  it('restores an inhabitant pushed into a hut onto the nearest valid cell', () => {
    const mesh = campMesh();
    const hut = CAMP.shelters[0]!;
    const pushed = { x: hut.x, z: hut.z };

    expect(mesh.findTriangleContainingXZ(pushed.x, pushed.z)).toBe(-1);

    const restored = restoreInhabitantPlacements(mesh, [pushed])[0]!;

    expect(mesh.findTriangleContainingXZ(restored.x, restored.z)).toBeGreaterThanOrEqual(0);
    expect(distance(pushed, restored)).toBeLessThanOrEqual(nearestMeshDistance(mesh, pushed) + 1e-4);
  });

  it('sees every inhabitant and restores only those pushed off the mesh', () => {
    const mesh = campMesh();
    const onMesh = SETTLED_SPOTS[3]!;
    const placements = [
      { x: onMesh.x, z: onMesh.z },
      { x: CAMP.woodStock.x, z: CAMP.woodStock.z },
      { x: CAMP.foodStock.x, z: CAMP.foodStock.z },
    ];

    const restored = restoreInhabitantPlacements(mesh, placements);

    expect(restored[0]).toEqual({ x: onMesh.x, z: onMesh.z });
    for (const point of restored) {
      expect(mesh.findTriangleContainingXZ(point.x, point.z)).toBeGreaterThanOrEqual(0);
    }
    expect(distance(placements[1]!, restored[1]!)).toBeLessThanOrEqual(
      nearestMeshDistance(mesh, placements[1]!) + 1e-4
    );
    expect(distance(placements[2]!, restored[2]!)).toBeLessThanOrEqual(
      nearestMeshDistance(mesh, placements[2]!) + 1e-4
    );
  });

  it('does not snap a hearth push to a distant triangle centre', () => {
    const mesh = campMesh();
    const pushed = { x: CAMP.fire.x, z: CAMP.fire.z };
    const restored = restoreInhabitantPlacements(mesh, [pushed])[0]!;
    const nearestCentre = nearestTriangleCentre(mesh, pushed);

    expect(distance(pushed, restored)).toBeLessThan(distance(pushed, nearestCentre) - CAMP_NAV_STEP * 0.25);
  });
});

function campMesh(): TriangleNavMesh {
  const baked = bakeCampNavMesh(bakeValley(), createSettledColony(1));
  return new TriangleNavMesh(baked.vertices, baked.indices);
}

function distance(a: { x: number; z: number }, b: { x: number; z: number }): number {
  return Math.hypot(b.x - a.x, b.z - a.z);
}

function nearestMeshDistance(mesh: TriangleNavMesh, point: { x: number; z: number }): number {
  let best = Number.POSITIVE_INFINITY;
  for (let index = 0; index < mesh.triangleCount; index += 1) {
    const candidate = closestPointOnTriangle(mesh, index, point.x, point.z);
    best = Math.min(best, Math.hypot(candidate.x - point.x, candidate.z - point.z));
  }
  return best;
}

function nearestTriangleCentre(mesh: TriangleNavMesh, point: { x: number; z: number }): { x: number; z: number } {
  let best = { x: 0, z: 0 };
  let bestDistance = Number.POSITIVE_INFINITY;
  for (let index = 0; index < mesh.triangleCount; index += 1) {
    const centre = mesh.getTriangleCenter(index);
    const candidateDistance = Math.hypot(centre[0]! - point.x, centre[2]! - point.z);
    if (candidateDistance >= bestDistance) continue;
    bestDistance = candidateDistance;
    best = { x: centre[0]!, z: centre[2]! };
  }
  return best;
}

function closestPointOnTriangle(
  mesh: TriangleNavMesh,
  triangle: number,
  x: number,
  z: number
): { x: number; z: number } {
  const ia = mesh.indices[triangle * 3]! * 3;
  const ib = mesh.indices[triangle * 3 + 1]! * 3;
  const ic = mesh.indices[triangle * 3 + 2]! * 3;
  const ax = mesh.vertices[ia]!;
  const az = mesh.vertices[ia + 2]!;
  const bx = mesh.vertices[ib]!;
  const bz = mesh.vertices[ib + 2]!;
  const cx = mesh.vertices[ic]!;
  const cz = mesh.vertices[ic + 2]!;
  return closestOnTriangle(x, z, ax, az, bx, bz, cx, cz);
}

function closestOnTriangle(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number
): { x: number; z: number } {
  const ab = closestOnSegment(px, pz, ax, az, bx, bz);
  const bc = closestOnSegment(px, pz, bx, bz, cx, cz);
  const ca = closestOnSegment(px, pz, cx, cz, ax, az);
  const dab = Math.hypot(ab.x - px, ab.z - pz);
  const dbc = Math.hypot(bc.x - px, bc.z - pz);
  const dca = Math.hypot(ca.x - px, ca.z - pz);
  if (dab <= dbc && dab <= dca) return ab;
  if (dbc <= dca) return bc;
  return ca;
}

function closestOnSegment(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): { x: number; z: number } {
  const dx = bx - ax;
  const dz = bz - az;
  const lengthSq = dx * dx + dz * dz;
  if (lengthSq < 1e-12) return { x: ax, z: az };
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lengthSq));
  return { x: ax + dx * t, z: az + dz * t };
}
