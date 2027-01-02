import { World } from '@naanouff/w3dts-core';
import { NavMeshSurfaceComponent } from '@naanouff/w3dts-navmesh';
import { describe, expect, it } from 'vitest';
import { createColony, type Colony } from '../src/game/colony';
import type { CampNavBakeReply, CampNavPlanner } from '../src/mocup/campNavPlannerClient';
import { createNavSpatialGrid, findTriangleAtXZ } from '../src/mocup/blockout/navSpatialGrid';
import {
  bakeCampNavMesh,
  navObstacleKey,
  nearestCampNavPoint,
  type CampNavMeshBake,
} from '../src/mocup/blockout/valleyNavMesh';
import { bakeValley } from '../src/mocup/blockout/valleyHeight';
import {
  createValleyNavRuntime,
  rebakeValleyNav,
  spawnCampNavSurface,
  type ValleyNavRuntime,
} from '../src/mocup/navRuntime';

const FIRST_SITE = { x: -5, z: -14 };
const SECOND_SITE = { x: -4, z: 11 };
const field = bakeValley();
const opening = createColony(1);
const withFirst = withSite(opening, 'warehouse:0', FIRST_SITE);
const withBoth = withSite(withFirst, 'warehouse:1', SECOND_SITE);
const firstBake = bakeCampNavMesh(field, withFirst);
const bothBake = bakeCampNavMesh(field, withBoth);

describe('camp nav rebake from the worker', () => {
  it('sends walkers beside a new building once the worker mesh is applied', () => {
    const { world, runtime, planner } = openCamp();
    expect(nearestCampNavPoint(FIRST_SITE.x, FIRST_SITE.z)).toEqual(FIRST_SITE);

    rebakeValleyNav(world, field, runtime, withFirst);
    planner.deliver(withFirst, firstBake);
    rebakeValleyNav(world, field, runtime, withFirst);

    const target = nearestCampNavPoint(FIRST_SITE.x, FIRST_SITE.z);
    expect(target).not.toEqual(FIRST_SITE);
    expect(walkable(runtime.mesh!, target)).toBe(true);
  });

  it('walks around the buildings of a resumed game, though its ground was baked without them', () => {
    const world = new World();
    const runtime: ValleyNavRuntime = createValleyNavRuntime(field);
    spawnCampNavSurface(world, field, runtime);
    const planner = createDeferredPlanner();
    runtime.planner = planner;

    rebakeValleyNav(world, field, runtime, withFirst);
    planner.deliver(withFirst, firstBake);
    rebakeValleyNav(world, field, runtime, withFirst);

    expect(walkable(runtime.mesh!, FIRST_SITE)).toBe(false);
  });

  it('keeps the latest obstacles when a second site opens before the first bake returns', () => {
    const { world, runtime, planner } = openCamp();

    rebakeValleyNav(world, field, runtime, withFirst);
    rebakeValleyNav(world, field, runtime, withBoth);
    planner.deliver(withFirst, firstBake);
    rebakeValleyNav(world, field, runtime, withBoth);
    planner.deliver(withBoth, bothBake);
    rebakeValleyNav(world, field, runtime, withBoth);

    expect(walkable(runtime.mesh!, FIRST_SITE)).toBe(false);
    expect(walkable(runtime.mesh!, SECOND_SITE)).toBe(false);
    const surface = world.getComponent(runtime.surfaceEntity!, NavMeshSurfaceComponent)!;
    expect(surface.indices).toBe(bothBake.indices);
    expect(planner.requested).toHaveLength(2);
  });

  it('keeps the current mesh when a site is cancelled before its bake returns', () => {
    const { world, runtime, planner } = openCamp();
    const current = runtime.mesh;

    rebakeValleyNav(world, field, runtime, withFirst);
    rebakeValleyNav(world, field, runtime, opening);
    planner.deliver(withFirst, firstBake);
    rebakeValleyNav(world, field, runtime, opening);

    expect(runtime.mesh).toBe(current);
    expect(planner.started.at(-1)).toBe(current);
    expect(planner.requested).toHaveLength(1);
  });
});

function openCamp() {
  const world = new World();
  const runtime: ValleyNavRuntime = createValleyNavRuntime(field);
  spawnCampNavSurface(world, field, runtime, opening);
  const planner = createDeferredPlanner();
  runtime.planner = planner;
  return { world, runtime, planner };
}

function createDeferredPlanner() {
  let reply: CampNavBakeReply | null = null;
  const requested: string[] = [];
  const started: CampNavMeshBake[] = [];
  const planner: CampNavPlanner = {
    start: (bake) => started.push(bake),
    requestBake: (colony) => requested.push(navObstacleKey(colony)),
    drainBake: () => {
      const next = reply;
      reply = null;
      return next;
    },
    requestPlan: () => 1,
    drain: () => [],
  };
  return Object.assign(planner, {
    requested,
    started,
    deliver(colony: Colony, bake: CampNavMeshBake) {
      reply = { key: navObstacleKey(colony), bake };
    },
  });
}

function withSite(colony: Colony, id: string, position: { x: number; z: number }): Colony {
  return {
    ...colony,
    structures: [
      ...colony.structures,
      { id, kind: 'warehouse', position, yaw: 0, state: 'site', buildPoints: 0 },
    ],
  };
}

function walkable(bake: CampNavMeshBake, point: { x: number; z: number }): boolean {
  return findTriangleAtXZ(createNavSpatialGrid(bake.vertices, bake.indices), point.x, point.z) >= 0;
}
