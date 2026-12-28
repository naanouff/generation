import { TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import { describe, expect, it } from 'vitest';
import { CAMP } from '../../src/mocup/layout';
import { bakeValley } from '../../src/mocup/blockout/valleyHeight';
import { bakeCampNavMesh } from '../../src/mocup/blockout/valleyNavMesh';
import { hutDoorPoint } from '../../src/gameView/hutStay';
import { planCampRoute } from '../../src/mocup/blockout/campNavPlanner';
import { SETTLED_SPOTS, createSettledColony } from '../support/settledCamp';

describe('hut door routing', () => {
  it('places each hut door on the camp navmesh so a night path can reach it', () => {
    const mesh = campMesh();
    const start = SETTLED_SPOTS[0]!;
    for (const index of CAMP.shelters.keys()) {
      const door = hutDoorPoint(index);
      expect(mesh.findTriangleContainingXZ(door.x, door.z)).toBeGreaterThanOrEqual(0);
      const plan = planCampRoute(mesh, [start.x, 0, start.z], [door.x, 0, door.z]);
      expect(plan.path.length).toBeGreaterThan(1);
    }
  });
});

function campMesh(): TriangleNavMesh {
  const bake = bakeCampNavMesh(bakeValley(), createSettledColony(1));
  return new TriangleNavMesh(bake.vertices, bake.indices);
}
