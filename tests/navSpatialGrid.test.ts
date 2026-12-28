import { TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import { describe, expect, it } from 'vitest';
import { createColony } from '../src/game/colony';
import { World } from '@naanouff/w3dts-core';
import { createValleyNavRuntime, spawnCampNavSurface } from '../src/mocup/navRuntime';
import { bakeValley } from '../src/mocup/blockout/valleyHeight';
import {
  createNavSpatialGrid,
  findTriangleAtXZ,
} from '../src/mocup/blockout/navSpatialGrid';
import {
  bakeCampNavMesh,
  nearestCampNavPoint,
  navObstacleKey,
} from '../src/mocup/blockout/valleyNavMesh';
import { CAMP } from '../src/mocup/layout';
import { SETTLED_SPOTS, createSettledColony } from './support/settledCamp';

describe('nav spatial grid', () => {
  it('finds the same containing triangle as TriangleNavMesh.findTriangleContainingXZ on walkable and obstacle points', () => {
    const bake = bakeCampNavMesh(bakeValley(), createSettledColony(1));
    const mesh = new TriangleNavMesh(bake.vertices, bake.indices);
    const grid = createNavSpatialGrid(bake.vertices, bake.indices);

    const samples = [
      { x: 0, z: -4 },
      { x: SETTLED_SPOTS[0]!.x, z: SETTLED_SPOTS[0]!.z },
      { x: CAMP.fire.x, z: CAMP.fire.z },
      { x: CAMP.shelters[0]!.x, z: CAMP.shelters[0]!.z },
      { x: 40, z: 0 },
      { x: -9, z: 0 },
    ];

    for (const sample of samples) {
      expect(findTriangleAtXZ(grid, sample.x, sample.z)).toBe(
        mesh.findTriangleContainingXZ(sample.x, sample.z)
      );
    }

    for (let z = -8; z <= 8; z += 0.5) {
      for (let x = -8; x <= 8; x += 0.5) {
        expect(findTriangleAtXZ(grid, x, z)).toBe(mesh.findTriangleContainingXZ(x, z));
      }
    }
  });

  it('returns -1 for points outside the camp navmesh', () => {
    const bake = bakeCampNavMesh(bakeValley(), createSettledColony(1));
    const grid = createNavSpatialGrid(bake.vertices, bake.indices);

    expect(findTriangleAtXZ(grid, CAMP.fire.x, CAMP.fire.z)).toBe(-1);
    expect(findTriangleAtXZ(grid, 40, 0)).toBe(-1);
  });

  it('caches nearestCampNavPoint until navObstacleKey changes', () => {
    const field = bakeValley();
    const colony = createColony(1);
    bakeCampNavMesh(field, colony);

    const tree = colony.resourceNodes.find((node) => node.kind.includes('tree'));
    expect(tree).toBeDefined();

    const first = nearestCampNavPoint(tree!.position.x, tree!.position.z);
    const cached = nearestCampNavPoint(tree!.position.x, tree!.position.z);
    expect(cached).toBe(first);

    const next = {
      ...colony,
      resourceNodes: colony.resourceNodes.filter((node) => node.id !== tree!.id),
    };
    expect(navObstacleKey(next)).not.toBe(navObstacleKey(colony));
    bakeCampNavMesh(field, next);

    const after = nearestCampNavPoint(tree!.position.x, tree!.position.z);
    expect(after).not.toBe(first);
    expect(nearestCampNavPoint(tree!.position.x, tree!.position.z)).toBe(after);
  });

  it('keeps the same nav obstacle key when a construction site becomes standing', () => {
    const colony = createColony(1);
    const site = {
      ...colony,
      structures: [
        ...colony.structures,
        {
          id: 'hut:2',
          kind: 'hut',
          position: { x: -7.5, z: -8.5 },
          yaw: 0,
          state: 'site' as const,
          buildPoints: 1,
        },
      ],
    };
    const standing = {
      ...site,
      structures: site.structures.map((structure) =>
        structure.id === 'hut:2' ? { ...structure, state: 'standing' as const, buildPoints: undefined } : structure
      ),
    };

    expect(navObstacleKey(standing)).toBe(navObstacleKey(site));
  });

  it('records the opening obstacle key so the first follow does not rebake the camp mesh', () => {
    const field = bakeValley();
    const colony = createColony(1);
    const world = new World();
    const runtime = createValleyNavRuntime(field);
    spawnCampNavSurface(world, field, runtime, colony);

    expect(runtime.obstacleKey).toBe(navObstacleKey(colony));
    expect(runtime.mesh).not.toBeNull();
  });
});
