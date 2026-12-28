import { TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import { describe, expect, it } from 'vitest';
import { JOBS } from '../../src/game/colony';
import { jobPostPoint } from '../../src/gameView/jobPosts';
import { bakeValley } from '../../src/mocup/blockout/valleyHeight';
import { bakeCampNavMesh, isOnCampNavMesh } from '../../src/mocup/blockout/valleyNavMesh';
import { planCampRoute } from '../../src/mocup/blockout/campNavPlanner';
import { SETTLED_SPOTS, createSettledColony } from '../support/settledCamp';

describe('job posts', () => {
  it('places every job post on the camp navmesh', () => {
    for (const job of JOBS) {
      const post = jobPostPoint(job);
      expect(isOnCampNavMesh(post.x, post.z)).toBe(true);
    }
  });

  it('can route from the camp to every job post', () => {
    const mesh = campMesh();
    const start = SETTLED_SPOTS[0]!;
    for (const job of JOBS) {
      const post = jobPostPoint(job);
      const plan = planCampRoute(mesh, [start.x, 0, start.z], [post.x, 0, post.z]);
      expect(plan.path.length, job).toBeGreaterThan(1);
    }
  });
});

function campMesh(): TriangleNavMesh {
  const bake = bakeCampNavMesh(bakeValley(), createSettledColony(1));
  return new TriangleNavMesh(bake.vertices, bake.indices);
}
