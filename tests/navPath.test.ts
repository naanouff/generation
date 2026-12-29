import { TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import { describe, expect, it } from 'vitest';
import { bakeValley } from '../src/mocup/blockout/valleyHeight';
import { bakeCampNavMesh } from '../src/mocup/blockout/valleyNavMesh';
import { countSharpTurns, filletNavPath, smoothNavPath } from '../src/mocup/blockout/navPath';
import { SETTLED_SPOTS, createSettledColony } from './support/settledCamp';

describe('camp nav path', () => {
  it('straightens a triangle-center camp path while staying on the mesh', () => {
    const mesh = campMesh();
    const start = SETTLED_SPOTS[3]!;
    const goal = SETTLED_SPOTS[2]!;
    const raw = mesh.findPath([start.x, 0, start.z], [goal.x, 0, goal.z]);
    const smoothed = smoothNavPath(mesh, raw);

    expect(raw.length).toBeGreaterThan(8);
    expect(countSharpTurns(raw, 0.35)).toBeGreaterThan(8);
    expect(smoothed.length).toBeGreaterThan(1);
    expect(smoothed.length).toBeLessThan(raw.length);
    expect(countSharpTurns(smoothed, 0.35)).toBeLessThan(countSharpTurns(raw, 0.35));
    expect(smoothed[0]![0]).toBeCloseTo(raw[0]![0], 5);
    expect(smoothed[0]![2]).toBeCloseTo(raw[0]![2], 5);
    expect(smoothed[smoothed.length - 1]![0]).toBeCloseTo(raw[raw.length - 1]![0], 5);
    expect(smoothed[smoothed.length - 1]![2]).toBeCloseTo(raw[raw.length - 1]![2], 5);

    for (const point of smoothed) {
      expect(mesh.findTriangleContainingXZ(point[0], point[2])).toBeGreaterThanOrEqual(0);
    }
  });

  it('rounds remaining corners with a curve that stays on the mesh', () => {
    const mesh = campMesh();
    const start = SETTLED_SPOTS[3]!;
    const goal = SETTLED_SPOTS[0]!;
    const smoothed = smoothNavPath(mesh, mesh.findPath([start.x, 0, start.z], [goal.x, 0, goal.z]));
    const curved = filletNavPath(mesh, smoothed);

    expect(smoothed.length).toBeGreaterThan(2);
    expect(curved.length).toBeGreaterThan(smoothed.length);
    expect(maxHeadingChange(curved)).toBeLessThan(maxHeadingChange(smoothed));
    expect(curved[0]![0]).toBeCloseTo(smoothed[0]![0], 5);
    expect(curved[0]![2]).toBeCloseTo(smoothed[0]![2], 5);
    expect(curved[curved.length - 1]![0]).toBeCloseTo(smoothed[smoothed.length - 1]![0], 5);
    expect(curved[curved.length - 1]![2]).toBeCloseTo(smoothed[smoothed.length - 1]![2], 5);

    for (const point of curved) {
      expect(mesh.findTriangleContainingXZ(point[0], point[2])).toBeGreaterThanOrEqual(0);
    }
  });
});

function campMesh(): TriangleNavMesh {
  const baked = bakeCampNavMesh(bakeValley(), createSettledColony(1));
  return new TriangleNavMesh(baked.vertices, baked.indices);
}

function maxHeadingChange(path: ReadonlyArray<readonly [number, number, number]>): number {
  let max = 0;
  let previous: number | null = null;
  for (let index = 1; index < path.length; index += 1) {
    const dx = path[index]![0] - path[index - 1]![0];
    const dz = path[index]![2] - path[index - 1]![2];
    if (Math.hypot(dx, dz) < 1e-5) continue;
    const yaw = Math.atan2(dx, dz);
    if (previous !== null) {
      let delta = yaw - previous;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      max = Math.max(max, Math.abs(delta));
    }
    previous = yaw;
  }
  return max;
}
