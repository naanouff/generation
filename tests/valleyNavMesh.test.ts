import { TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import { beforeEach, describe, expect, it } from 'vitest';
import { CAMP, RIVER } from '../src/mocup/layout';
import { sampleRiverHit } from '../src/mocup/blockout/valleyElevation';
import { collectMeadowScatter } from '../src/mocup/blockout/meadowScatter';
import { collectValleyRocks } from '../src/mocup/blockout/valleyTrees';
import { bakeValley } from '../src/mocup/blockout/valleyHeight';
import { createColony } from '../src/game/colony';
import { startConstruction } from '../src/game/construction';
import { setPlacementTerrain } from '../src/game/systems/placement';
import {
  CAMP_AGENT_RADIUS,
  CAMP_NAV_RADIUS,
  bakeCampNavMesh,
  isCampWalkable,
} from '../src/mocup/blockout/valleyNavMesh';
import { SETTLED_SPOTS, createSettledColony } from './support/settledCamp';

describe('camp navmesh', () => {
  beforeEach(() => {
    bakeCampNavMesh(bakeValley(), createSettledColony(1));
  });

  it('opens the whole clearing on a new start, then blocks the fire where the player built it', () => {
    const colony = createColony(1);
    bakeCampNavMesh(bakeValley(), colony);
    expect(isCampWalkable(CAMP.fire.x, CAMP.fire.z)).toBe(true);
    expect(isCampWalkable(CAMP.shelters[0]!.x, CAMP.shelters[0]!.z)).toBe(true);

    const fire = { id: 'campfire:0', kind: 'campfire', position: { x: 4, z: -5 }, yaw: 0, state: 'standing' } as const;
    bakeCampNavMesh(bakeValley(), { ...colony, structures: [...colony.structures, fire] });
    expect(isCampWalkable(4, -5)).toBe(false);
    expect(isCampWalkable(CAMP.fire.x, CAMP.fire.z)).toBe(true);
  });

  it('keeps water, the hearth, a hut and a stock off the walkable camp', () => {
    expect(isCampWalkable(-9, 0)).toBe(false);
    expect(isCampWalkable(CAMP.fire.x, CAMP.fire.z)).toBe(false);
    expect(isCampWalkable(CAMP.shelters[0]!.x, CAMP.shelters[0]!.z)).toBe(false);
    expect(isCampWalkable(CAMP.woodStock.x, CAMP.woodStock.z)).toBe(false);
    expect(isCampWalkable(CAMP.foodStock.x, CAMP.foodStock.z)).toBe(false);
  });

  it('keeps a dirt point of the camp on the walkable mesh', () => {
    expect(isCampWalkable(0, -4)).toBe(true);
  });

  it('leaves the free third shelter spot walkable beside two huts', () => {
    const colony = createSettledColony(1);
    expect(colony.structures.filter((structure) => structure.kind === 'hut')).toHaveLength(2);
    expect(isCampWalkable(1.4, 4.4)).toBe(true);
  });

  it('blocks a newly built hut from the colony structures', () => {
    setPlacementTerrain({
      heightAt: () => 1,
      riverDistance: () => 20,
      onCampBank: () => true,
    });
    const colony = startConstruction(createSettledColony(1), 'hut', { x: -7.5, z: -8.5, yaw: 0 });
    bakeCampNavMesh(bakeValley(), colony);
    expect(isCampWalkable(-7.5, -8.5)).toBe(false);
  });

  it('keeps a body radius of clearance around huts and the wood stock', () => {
    const hut = CAMP.shelters[0]!;
    expect(CAMP_AGENT_RADIUS).toBeGreaterThanOrEqual(0.28 * 1.5);
    expect(CAMP_AGENT_RADIUS).toBeLessThanOrEqual(0.28 * 2);
    expect(isCampWalkable(hut.x + 1.4, hut.z)).toBe(false);
    expect(isCampWalkable(CAMP.woodStock.x + 0.6, CAMP.woodStock.z)).toBe(false);
  });

  it('keeps the hut footprints, camp rocks and camp bushes off the walkable mesh', () => {
    for (const hut of CAMP.shelters.slice(0, 2)) {
      expect(isCampWalkable(hut.x + 2.1, hut.z)).toBe(false);
    }

    for (const rock of collectValleyRocks()) {
      if (Math.hypot(rock.x, rock.z) > CAMP_NAV_RADIUS) continue;
      expect(isCampWalkable(rock.x, rock.z)).toBe(false);
    }

    const bushes = collectMeadowScatter(bakeValley()).filter(
      (item) => item.kind === 'bush' && Math.hypot(item.x, item.z) <= CAMP_NAV_RADIUS
    );
    expect(bushes.length).toBeGreaterThan(0);
    for (const bush of bushes) {
      expect(isCampWalkable(bush.x, bush.z)).toBe(false);
    }
  });

  it('keeps mesh triangles from leaking into unwalkable ground', () => {
    const mesh = campMesh();
    for (let z = -8; z <= 8; z += 0.25) {
      for (let x = -8; x <= 8; x += 0.25) {
        if (mesh.findTriangleContainingXZ(x, z) < 0) continue;
        expect(isCampWalkable(x, z)).toBe(true);
      }
    }
  });

  it('keeps every current inhabitant pose on the camp navmesh', () => {
    const mesh = campMesh();

    for (const person of SETTLED_SPOTS) {
      expect(isCampWalkable(person.x, person.z)).toBe(true);
      expect(mesh.findTriangleContainingXZ(person.x, person.z)).toBeGreaterThanOrEqual(0);
    }
  });

  it('finds a camp path that stays on the mesh and out of the water', () => {
    const mesh = campMesh();
    const start = SETTLED_SPOTS[3]!;
    const goal = SETTLED_SPOTS[2]!;
    const path = mesh.findPath([start.x, 0, start.z], [goal.x, 0, goal.z]);

    expect(path.length).toBeGreaterThan(1);
    for (const point of path) {
      expect(mesh.findTriangleContainingXZ(point[0], point[2])).toBeGreaterThanOrEqual(0);
      expect(sampleRiverHit(point[0], point[2]).dist).toBeGreaterThan(RIVER.waterHalfWidth);
    }
  });
});

function campMesh(): TriangleNavMesh {
  const baked = bakeCampNavMesh(bakeValley(), createSettledColony(1));
  return new TriangleNavMesh(baked.vertices, baked.indices);
}
