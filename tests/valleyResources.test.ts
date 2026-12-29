import { describe, expect, it } from 'vitest';
import { createColony } from '../src/game/colony';
import { createValleyResourceNodes } from '../src/game/model/valleyNodesPreset';
import { selectHarvestTarget } from '../src/game/systems/harvesting';
import { distanceToRiver } from '../src/mocup/blockout/valleyHeight';
import { collectRiverBendStones } from '../src/mocup/blockout/riverStones';
import { isRiverFrozen, walkHeight } from '../src/mocup/blockout/riverIce';
import { sampleRiverHit, sampleRiverWaterHeight } from '../src/mocup/blockout/valleyElevation';
import { bakeValley, sampleValleyHeight } from '../src/mocup/blockout/valleyHeight';
import {
  CAMP_NAV_RADIUS,
  bakeCampNavMesh,
  isOnCampNavMesh,
  nearestCampNavPoint,
} from '../src/mocup/blockout/valleyNavMesh';
import { RIVER } from '../src/mocup/layout';

const nodes = createValleyResourceNodes();
const isTree = (kind: string) => kind.includes('tree');

describe('valley resources', () => {
  it('turns the far forest into real trees, on the bank it stands on', () => {
    expect(nodes.filter((node) => node.farBank && isTree(node.kind)).length).toBeGreaterThanOrEqual(20);
    for (const node of nodes) {
      const east = node.position.x > sampleRiverHit(node.position.x, node.position.z).x;
      expect(east, node.id).toBe(!node.farBank);
      expect(Math.hypot(node.position.x, node.position.z), node.id).toBeLessThan(CAMP_NAV_RADIUS);
      if (isTree(node.kind)) {
        expect(distanceToRiver(node.position.x, node.position.z), node.id).toBeGreaterThan(RIVER.carveWidth);
      }
    }
  });

  it('lets a worker walk up to every resource of both banks', () => {
    const field = bakeValley();
    const colony = createColony(1);
    bakeCampNavMesh(field, colony);
    expect(isOnCampNavMesh(-13, -3)).toBe(true);
    for (const { id, position } of nodes) {
      const spot = nearestCampNavPoint(position.x, position.z);
      expect(Math.hypot(spot.x - position.x, spot.z - position.z), id).toBeLessThan(3.5);
    }
  });

  it('never stands two resources in each other', () => {
    for (const [index, node] of nodes.entries()) {
      for (const other of nodes.slice(index + 1)) {
        const gap = Math.hypot(node.position.x - other.position.x, node.position.z - other.position.z);
        expect(gap, `${node.id} ${other.id}`).toBeGreaterThan(0.9);
      }
    }
  });

  it('makes the boulders of the river bends harvestable', () => {
    for (const stone of collectRiverBendStones(bakeValley())) {
      const node = nodes.find((entry) => Math.hypot(entry.position.x - stone.x, entry.position.z - stone.z) < 0.05);
      expect(node?.kind).toBe('stone_boulder');
    }
  });

  it('works the camp bank first, and crosses on demand or when the bank is bare', () => {
    const colony = createColony(1);
    expect(selectHarvestTarget(colony, 'wood', 'autumn')?.farBank).toBe(false);
    const far = nodes.find((node) => node.farBank && isTree(node.kind))!;
    expect(selectHarvestTarget({ ...colony, priorityNodeId: far.id }, 'wood', 'autumn')?.id).toBe(far.id);
    const bare = { ...colony, resourceNodes: colony.resourceNodes.filter((node) => node.farBank) };
    expect(selectHarvestTarget(bare, 'wood', 'autumn')?.farBank).toBe(true);
  });
});

describe('river ice', () => {
  it('holds from the first day of winter', () => {
    expect(isRiverFrozen({ day: 15 })).toBe(false);
    expect(isRiverFrozen({ day: 16 })).toBe(true);
  });

  it('carries a walker on the ice instead of the bed, and changes nothing on land', () => {
    const field = bakeValley();
    const [x, z] = [-10, 6];
    expect(walkHeight(field, x, z, false)).toBe(sampleValleyHeight(field, x, z));
    expect(walkHeight(field, x, z, true)).toBeGreaterThan(sampleRiverWaterHeight(x, z));
    expect(walkHeight(field, 5, 5, true)).toBe(sampleValleyHeight(field, 5, 5));
  });
});
