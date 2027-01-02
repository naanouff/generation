import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import {
  addStock,
  assignJob,
  type Colony,
  stocksOf,
  withStocks,
} from '../../src/game/colony';
import { GAME_DAY_SECONDS } from '../../src/game/clock';
import { RESOURCE_DEFS } from '../../src/game/model/resources';
import { resourceNodeDef, RESOURCE_NODE_DEFS } from '../../src/game/model/resourceNodes';
import { createValleyResourceNodes } from '../../src/game/model/valleyNodesPreset';
import { stepGame } from '../../src/game/kernel/runner';
import { createGame, tickGame } from '../../src/game/step';
import {
  harvestNode,
  refreshSeasonalNodes,
  selectHarvestTarget,
  stepHarvesting,
} from '../../src/game/systems/harvesting';
import { createSettledColony, createSettledGame } from '../support/settledCamp';

describe('resource node contracts', () => {
  it('exposes stone as a non-food material and catalogues trees, stone, berries, mushrooms, and carrots', () => {
    expect(RESOURCE_DEFS.stone.category).toBe('material');
    expect(RESOURCE_DEFS.stone.rationValue).toBe(0);
    expect(RESOURCE_DEFS.stone.spoilRatePerDay).toBe(0);

    expect(RESOURCE_NODE_DEFS.broadleaf_tree.maxAmount).toBe(15);
    expect(RESOURCE_NODE_DEFS.fir_tree.maxAmount).toBe(15);
    expect(RESOURCE_NODE_DEFS.stone_boulder.maxAmount).toBe(15);
    expect(RESOURCE_NODE_DEFS.stone_outcrop.maxAmount).toBe(8);
    expect(RESOURCE_NODE_DEFS.berry_bush.maxAmount).toBe(4);
    expect(RESOURCE_NODE_DEFS.mushroom_patch.maxAmount).toBe(6);
    expect(RESOURCE_NODE_DEFS.wild_carrot.maxAmount).toBe(5);
    expect(RESOURCE_NODE_DEFS.broadleaf_tree.regrowth).toBe('none');
    expect(RESOURCE_NODE_DEFS.wild_carrot.regrowth).toBe('none');
    expect(RESOURCE_NODE_DEFS.berry_bush.regrowth).not.toBe('none');
    expect(RESOURCE_NODE_DEFS.mushroom_patch.regrowth).not.toBe('none');
  });

  it('creates a camp-bank harvest layout with remaining amounts and capped starting piles', () => {
    const colony = createSettledColony(4);
    const nodes = colony.resourceNodes;
    expect(nodes.filter((node) => node.kind === 'broadleaf_tree' || node.kind === 'fir_tree').length).toBeGreaterThanOrEqual(15);
    expect(nodes.filter((node) => node.kind === 'berry_bush').length).toBeGreaterThanOrEqual(6);
    expect(nodes.filter((node) => node.kind === 'mushroom_patch').length).toBeGreaterThanOrEqual(6);
    expect(nodes.filter((node) => node.kind === 'wild_carrot').length).toBeGreaterThanOrEqual(6);
    expect(nodes.filter((node) => node.kind === 'stone_boulder' || node.kind === 'stone_outcrop').length).toBeGreaterThanOrEqual(6);
    expect(nodes.every((node) => node.remaining === RESOURCE_NODE_DEFS[node.kind].maxAmount * node.growth)).toBe(true);
    expect(createValleyResourceNodes()).toHaveLength(nodes.length);

    expect(colony.structures.find((structure) => structure.id === 'storage:wood')?.kind).toBe('wood_pile');
    expect(colony.structures.find((structure) => structure.id === 'storage:stone')?.stored?.stone).toBe(BALANCE.startStone);
    expect(stocksOf(colony).stone).toBe(BALANCE.startStone);
    expect(stocksOf(colony).wood).toBe(BALANCE.startWood);
  });

  it('keeps the harvest target until the node is empty', () => {
    let colony: Colony = createSettledColony(1);
    const first = selectHarvestTarget(colony, 'wood', 'autumn')!;
    while (colony.resourceNodes.some(({ id }) => id === first.id)) {
      expect(selectHarvestTarget(colony, 'wood', 'autumn')!.id).toBe(first.id);
      colony = withStocks(harvestNode(colony, first.id, 2), { wood: 0 });
    }
    expect(selectHarvestTarget(colony, 'wood', 'autumn')!.id).not.toBe(first.id);
  });
});

describe('spatial harvesting', () => {
  it('depletes a tree to 0 wood and removes it, and removes a carrot patch the same way', () => {
    let colony = createSettledColony(1);
    const tree = colony.resourceNodes.find((node) => node.kind === 'broadleaf_tree')!;
    colony = harvestNode(colony, tree.id, 15);
    expect(colony.resourceNodes.find((node) => node.id === tree.id)).toBeUndefined();
    expect(stocksOf(colony).wood).toBe(BALANCE.startWood + 15);

    const carrot = colony.resourceNodes.find((node) => node.kind === 'wild_carrot')!;
    colony = harvestNode(colony, carrot.id, 5);
    expect(colony.resourceNodes.find((node) => node.id === carrot.id)).toBeUndefined();
  });

  it('leaves a harvested berry bush in place at 0 and refills it at the next late summer', () => {
    let colony = createSettledColony(1);
    const bush = colony.resourceNodes.find((node) => node.kind === 'berry_bush')!;
    colony = harvestNode(colony, bush.id, bush.remaining);
    const emptied = colony.resourceNodes.find((node) => node.id === bush.id);
    expect(emptied?.remaining).toBe(0);
    expect(emptied?.active).toBe(true);

    colony = refreshSeasonalNodes(colony, 'winter');
    expect(colony.resourceNodes.find((node) => node.id === bush.id)?.remaining).toBe(0);

    colony = refreshSeasonalNodes(colony, 'lateSummer');
    expect(colony.resourceNodes.find((node) => node.id === bush.id)?.remaining).toBe(BALANCE.berryAmount);
  });

  it('keeps a harvested berry bush empty on the next late-summer day of the same season', () => {
    let colony = createSettledGame(1);
    const bush = colony.resourceNodes.find((node) => node.kind === 'berry_bush')!;
    colony = harvestNode(colony, bush.id, bush.remaining);
    colony = tickGame(colony, GAME_DAY_SECONDS);
    expect(colony.day).toBe(2);
    expect(colony.resourceNodes.find((node) => node.id === bush.id)?.remaining).toBe(0);
  });

  it('makes mushrooms gatherable only in autumn and refills them then', () => {
    let colony = createSettledColony(1);
    colony = refreshSeasonalNodes(colony, 'lateSummer');
    const patch = colony.resourceNodes.find((node) => node.kind === 'mushroom_patch')!;
    expect(selectHarvestTarget(colony, 'gathering', 'lateSummer')?.kind).not.toBe('mushroom_patch');

    colony = refreshSeasonalNodes(colony, 'autumn');
    expect(colony.resourceNodes.find((node) => node.id === patch.id)?.remaining).toBe(6);
    colony = harvestNode(colony, patch.id, 6);
    expect(colony.resourceNodes.find((node) => node.id === patch.id)).toBeUndefined();

    colony = refreshSeasonalNodes(colony, 'winter');
    colony = refreshSeasonalNodes(colony, 'autumn');
    expect(colony.resourceNodes.some((node) => node.kind === 'mushroom_patch' && node.remaining === 6)).toBe(true);
  });

  it('prefers the priority node when it matches the job, otherwise the nearest valid node', () => {
    let colony = createSettledColony(2);
    const trees = colony.resourceNodes.filter((node) => node.kind === 'broadleaf_tree' || node.kind === 'fir_tree');
    const nearest = selectHarvestTarget(colony, 'wood', 'lateSummer');
    expect(nearest).not.toBeNull();
    const farther = trees.find((node) => node.id !== nearest!.id)!;
    colony = { ...colony, priorityNodeId: farther.id };
    expect(selectHarvestTarget(colony, 'wood', 'lateSummer')?.id).toBe(farther.id);
    expect(selectHarvestTarget(colony, 'gathering', 'lateSummer')?.id).not.toBe(farther.id);
  });

  it('stops harvesting a resource when storage for that resource is full', () => {
    let colony = withStocks(createSettledColony(1), { wood: 45, vegetable: 20, dried: 0, stone: 0 });
    colony = assignJob(colony, 'wood', 1);
    const before = colony.resourceNodes.find((node) => node.kind === 'broadleaf_tree')!.remaining;
    colony = stepHarvesting(colony, 1);
    expect(stocksOf(colony).wood).toBe(45);
    expect(colony.resourceNodes.find((node) => node.kind === 'broadleaf_tree')!.remaining).toBe(before);
  });
});

describe('gathering across days', () => {
  it('moves on to the next bush once one is empty, instead of returning to a crumb forever', () => {
    let game = assignJob(assignJob(createGame(3), 'gathering', 1), 'water', 1);
    let gathered = 0;
    while (game.day < 9) {
      const step = stepGame(game, 0.25);
      for (const event of step.events) {
        if (event.type === 'stockMoved' && event.reason === 'harvest' && event.resource !== 'water') gathered += event.amount;
      }
      game = step.colony;
    }
    // Five summer days at 4, then three autumn days at 3, minus the first morning.
    expect(gathered).toBeGreaterThan(28);
  });
});
