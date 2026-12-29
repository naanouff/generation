import { TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import { describe, expect, it } from 'vitest';
import { planCampRoute } from '../src/mocup/blockout/campNavPlanner';
import { bakeValley } from '../src/mocup/blockout/valleyHeight';
import { bakeCampNavMesh } from '../src/mocup/blockout/valleyNavMesh';
import { SETTLED_SPOTS, createSettledColony } from './support/settledCamp';

describe('camp nav planner', () => {
  it('plans a walkable camp route between two inhabitant poses', () => {
    const mesh = campMesh();
    const start = SETTLED_SPOTS[3]!;
    const goal = SETTLED_SPOTS[2]!;
    const planned = planCampRoute(
      mesh,
      [start.x, 0, start.z],
      [goal.x, 0, goal.z]
    );

    expect(planned.destination).not.toBeNull();
    expect(planned.path.length).toBeGreaterThan(1);
    expect(planned.path[0]![0]).toBeCloseTo(start.x, 1);
    expect(planned.path[planned.path.length - 1]![0]).toBeCloseTo(goal.x, 1);
    for (const point of planned.path) {
      expect(mesh.findTriangleContainingXZ(point[0], point[2])).toBeGreaterThanOrEqual(0);
    }
  });

  it('picks a walkable wander destination and a path toward it', () => {
    const mesh = campMesh();
    const start = SETTLED_SPOTS[0]!;
    const planned = planCampRoute(mesh, [start.x, 0, start.z], null, sequenceRandom([0.17, 0.63, 0.41]));

    expect(planned.destination).not.toBeNull();
    expect(Math.hypot(planned.destination![0] - start.x, planned.destination![2] - start.z)).toBeGreaterThan(0.6);
    expect(mesh.findTriangleContainingXZ(planned.destination![0], planned.destination![2])).toBeGreaterThanOrEqual(0);
    expect(planned.path.length).toBeGreaterThan(1);
  });

  it('still reaches a set destination when reserved paths block the first corridor', () => {
    const mesh = campMesh();
    const start = SETTLED_SPOTS[3]!;
    const goal = SETTLED_SPOTS[2]!;
    const blocked = planCampRoute(mesh, [start.x, 0, start.z], [goal.x, 0, goal.z]);
    const planned = planCampRoute(
      mesh,
      [start.x, 0, start.z],
      [goal.x, 0, goal.z],
      Math.random,
      [blocked.path]
    );

    expect(planned.path.length).toBeGreaterThan(1);
    expect(planned.path[planned.path.length - 1]![0]).toBeCloseTo(goal.x, 1);
  });
});

function campMesh(): TriangleNavMesh {
  const baked = bakeCampNavMesh(bakeValley(), createSettledColony(1));
  return new TriangleNavMesh(baked.vertices, baked.indices);
}

function sequenceRandom(values: number[]): () => number {
  let index = 0;
  return () => {
    const value = values[index] ?? 0;
    index += 1;
    return value;
  };
}
