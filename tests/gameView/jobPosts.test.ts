import { TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import { describe, expect, it } from 'vitest';
import { JOBS } from '../../src/game/colony';
import { fireRallyPoint, jobPostPoint } from '../../src/gameView/jobPosts';
import { bakeValley } from '../../src/mocup/blockout/valleyHeight';
import { bakeCampNavMesh, isOnCampNavMesh } from '../../src/mocup/blockout/valleyNavMesh';
import { planCampRoute } from '../../src/mocup/blockout/campNavPlanner';
import { CAMP } from '../../src/mocup/layout';

describe('job posts', () => {
  it('places every job post and the night fire rally on the camp navmesh', () => {
    for (const job of JOBS) {
      const post = jobPostPoint(job);
      expect(isOnCampNavMesh(post.x, post.z)).toBe(true);
    }
    const fire = fireRallyPoint();
    expect(isOnCampNavMesh(fire.x, fire.z)).toBe(true);
  });

  it('can route from the camp to every job post', () => {
    const mesh = campMesh();
    const start = CAMP.inhabitants[0]!;
    for (const job of JOBS) {
      const post = jobPostPoint(job);
      const plan = planCampRoute(mesh, [start.x, 0, start.z], [post.x, 0, post.z]);
      expect(plan.path.length, job).toBeGreaterThan(1);
    }
  });
});

function campMesh(): TriangleNavMesh {
  const bake = bakeCampNavMesh(bakeValley());
  return new TriangleNavMesh(bake.vertices, bake.indices);
}
