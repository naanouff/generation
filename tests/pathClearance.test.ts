import { TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import { describe, expect, it } from 'vitest';
import { planCampRoute } from '../src/mocup/blockout/campNavPlanner';
import {
  PATH_CLEARANCE,
  minDistanceBetweenPaths,
  pathClearsReserved,
  pointClearsReserved,
} from '../src/mocup/blockout/pathClearance';
import { AGENT_SEPARATION } from '../src/mocup/blockout/inhabitantSeparation';
import { bakeValley } from '../src/mocup/blockout/valleyHeight';
import { bakeCampNavMesh } from '../src/mocup/blockout/valleyNavMesh';
import { SETTLED_SPOTS, createSettledColony } from './support/settledCamp';

describe('path clearance', () => {
  it('keeps path clearance at two inhabitant footprint radii', () => {
    expect(PATH_CLEARANCE).toBeCloseTo(AGENT_SEPARATION, 5);
  });

  it('measures two parallel paths closer than two radii as overlapping', () => {
    const left = [
      [0, 0, 0],
      [0, 0, 4],
    ] as Array<[number, number, number]>;
    const right = [
      [0.5, 0, 0],
      [0.5, 0, 4],
    ] as Array<[number, number, number]>;

    expect(minDistanceBetweenPaths(left, right)).toBeLessThan(PATH_CLEARANCE);
    expect(pathClearsReserved(right, [left])).toBe(false);
  });

  it('accepts two paths that stay at least two radii apart', () => {
    const left = [
      [0, 0, 0],
      [0, 0, 4],
    ] as Array<[number, number, number]>;
    const right = [
      [1.2, 0, 0],
      [1.2, 0, 4],
    ] as Array<[number, number, number]>;

    expect(minDistanceBetweenPaths(left, right)).toBeGreaterThanOrEqual(PATH_CLEARANCE);
    expect(pathClearsReserved(right, [left])).toBe(true);
  });

  it('plans a camp route that stays two radii away from an already reserved path', () => {
    const mesh = campMesh();
    const firstStart = SETTLED_SPOTS[3]!;
    const firstGoal = SETTLED_SPOTS[2]!;
    const reserved = planCampRoute(
      mesh,
      [firstStart.x, 0, firstStart.z],
      [firstGoal.x, 0, firstGoal.z]
    );
    const secondStart = { x: 8, z: -5 };
    const secondGoal = { x: 8, z: 5 };
    const planned = planCampRoute(
      mesh,
      [secondStart.x, 0, secondStart.z],
      [secondGoal.x, 0, secondGoal.z],
      Math.random,
      [reserved.path]
    );

    expect(reserved.path.length).toBeGreaterThan(1);
    expect(mesh.findTriangleContainingXZ(secondStart.x, secondStart.z)).toBeGreaterThanOrEqual(0);
    expect(mesh.findTriangleContainingXZ(secondGoal.x, secondGoal.z)).toBeGreaterThanOrEqual(0);
    expect(pointClearsReserved([secondStart.x, 0, secondStart.z], [reserved.path])).toBe(true);
    expect(pointClearsReserved([secondGoal.x, 0, secondGoal.z], [reserved.path])).toBe(true);
    expect(planned.path.length).toBeGreaterThan(1);
    expect(pathClearsReserved(planned.path, [reserved.path])).toBe(true);
    expect(clearedTailDistance(planned.path, reserved.path)).toBeGreaterThanOrEqual(PATH_CLEARANCE - 1e-3);
    for (const point of planned.path) {
      expect(mesh.findTriangleContainingXZ(point[0], point[2])).toBeGreaterThanOrEqual(0);
    }
  });

  it('does not pick a wander destination on a reserved path', () => {
    const mesh = campMesh();
    const first = SETTLED_SPOTS[3]!;
    const reserved = planCampRoute(
      mesh,
      [first.x, 0, first.z],
      [SETTLED_SPOTS[2]!.x, 0, SETTLED_SPOTS[2]!.z]
    );
    const start = SETTLED_SPOTS[0]!;
    const planned = planCampRoute(
      mesh,
      [start.x, 0, start.z],
      null,
      sequenceRandom([0.17, 0.63, 0.41, 0.22, 0.81, 0.09, 0.55]),
      [reserved.path]
    );

    expect(planned.destination).not.toBeNull();
    expect(pathClearsReserved(planned.path, [reserved.path])).toBe(true);
    expect(
      reserved.path.every(
        (point) =>
          Math.hypot(point[0] - planned.destination![0], point[2] - planned.destination![2]) >=
          PATH_CLEARANCE - 1e-3
      )
    ).toBe(true);
  });
});

function campMesh(): TriangleNavMesh {
  const baked = bakeCampNavMesh(bakeValley(), createSettledColony(1));
  return new TriangleNavMesh(baked.vertices, baked.indices);
}

function clearedTailDistance(
  path: ReadonlyArray<ArrayLike<number>>,
  reserved: ReadonlyArray<ArrayLike<number>>
): number {
  const tail = path.filter(
    (point, index) =>
      index > 0 &&
      reserved.every(
        (other) => Math.hypot(point[0]! - other[0]!, point[2]! - other[2]!) >= PATH_CLEARANCE - 1e-3
      )
  );
  if (tail.length === 0) return 0;
  return minDistanceBetweenPaths(tail, reserved);
}

function sequenceRandom(values: number[]): () => number {
  let index = 0;
  return () => {
    const value = values[index] ?? Math.random();
    index += 1;
    return value;
  };
}
