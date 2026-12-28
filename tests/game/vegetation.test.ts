import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { seasonForDay } from '../../src/game/clock';
import { createColony, type Colony, type ResourceNodeInstance } from '../../src/game/colony';
import { outdoorTempC } from '../../src/game/climate';
import type { DomainEvent } from '../../src/game/kernel/events';
import { blocksTheWay, plantStage } from '../../src/game/model/plants';
import { nodeIsHarvestable } from '../../src/game/model/resourceNodes';
import { harvestNode } from '../../src/game/systems/harvesting';
import { deathDay, growVegetation } from '../../src/game/systems/vegetation';

const day = (colony: Colony, at: number): Colony => growVegetation({ ...colony, day: at });
const find = (colony: Colony, id: string): ResourceNodeInstance | undefined =>
  colony.resourceNodes.find((node) => node.id === id);

function liveUntil(colony: Colony, from: number, to: number, events: DomainEvent[] = []): Colony {
  let next = colony;
  for (let at = from; at <= to; at += 1) next = growVegetation({ ...next, day: at }, (event) => events.push(event));
  return next;
}

describe('growing plants', () => {
  it('grows a young tree through summer and autumn, with more wood each day, and rests in winter', () => {
    const colony = createColony(1);
    const young = colony.resourceNodes.find((node) => node.kind === 'broadleaf_tree' && node.growth < 0.5)!;
    const summer = find(day(colony, 2), young.id)!;
    expect(summer.growth).toBeGreaterThan(young.growth);
    expect(summer.remaining).toBeGreaterThan(young.remaining);
    const autumn = find(day(colony, 8), young.id)!;
    expect(autumn.growth).toBeGreaterThan(young.growth);
    expect(autumn.growth).toBeLessThan(summer.growth);
    expect(find(day(colony, 20), young.id)!.growth).toBe(young.growth);
  });

  it('keeps shoots from the axe until they are big enough, and lets people walk past them', () => {
    const shoot = createColony(1).resourceNodes.find((node) => node.kind === 'fir_tree' && node.growth < 0.5)!;
    expect(plantStage(shoot)).toBe('shoot');
    expect(nodeIsHarvestable(shoot, 'autumn')).toBe(false);
    expect(blocksTheWay(shoot)).toBe(false);
    const young = { ...shoot, growth: 0.6 };
    expect(plantStage(young)).toBe('young');
    expect(nodeIsHarvestable(young, 'autumn')).toBe(true);
    expect(blocksTheWay(young)).toBe(true);
  });

  it('sprouts again where a tree was felled, unless someone built there', () => {
    const colony = createColony(1);
    const tree = colony.resourceNodes.find((node) => node.kind === 'broadleaf_tree' && node.growth === 1)!;
    const felled = harvestNode(colony, tree.id, tree.remaining);
    const sprout = find(liveUntil(felled, 2, 15), tree.id)!;
    expect(sprout.growth).toBeGreaterThanOrEqual(BALANCE.sproutGrowth);
    expect(sprout.growth).toBeLessThan(0.7);

    const hut = { id: 'hut:9', kind: 'hut', position: tree.position, yaw: 0, state: 'standing' as const };
    const built = { ...felled, structures: [...felled.structures, hut] };
    expect(find(liveUntil(built, 2, 15), tree.id)).toBeUndefined();
    expect(find(liveUntil(felled, 16, 25), tree.id)).toBeUndefined();
  });
});

describe('dying plants', () => {
  it('lets a few old trees die, stand dry for some days with less wood, then fall', () => {
    let colony = createColony(1);
    const doomed = colony.resourceNodes
      .filter((node) => node.kind.includes('tree') && node.growth === 1)
      .map((node) => ({ node, at: deathDay(colony.seed, node.id, BALANCE.treeDeathChance) }))
      .filter((entry) => entry.at !== null);
    expect(doomed.length).toBeGreaterThan(0);
    expect(doomed.length).toBeLessThan(12);

    const { node, at } = doomed[0]!;
    colony = day(colony, at!);
    const dead = find(colony, node.id)!;
    expect(plantStage(dead)).toBe('dead');
    expect(dead.remaining).toBeLessThan(node.remaining);
    expect(nodeIsHarvestable(dead, seasonForDay(at!))).toBe(true);

    expect(find(day(colony, at! + BALANCE.deadTreeDays - 1), node.id)).toBeDefined();
    const events: DomainEvent[] = [];
    growVegetation({ ...colony, day: at! + BALANCE.deadTreeDays }, (event) => events.push(event));
    expect(events).toContainEqual(expect.objectContaining({ type: 'vegetationChanged', change: 'fell' }));
  });

  it('freezes the carrots on the first day of winter, then clears them', () => {
    const events: DomainEvent[] = [];
    const frozen = growVegetation({ ...createColony(1), day: 16 }, (event) => events.push(event));
    const carrots = frozen.resourceNodes.filter((node) => node.kind === 'wild_carrot');
    expect(carrots).toHaveLength(6);
    expect(carrots.every((node) => plantStage(node) === 'dead')).toBe(true);
    expect(events).toContainEqual({ type: 'vegetationChanged', kind: 'wild_carrot', change: 'froze', count: 6, day: 16 });
    expect(day(frozen, 17).resourceNodes.some((node) => node.kind === 'wild_carrot')).toBe(false);
  });
});

describe('temperature between seasons', () => {
  it('glides over the change instead of dropping at midnight, and keeps the heart of each season', () => {
    const colony = createColony(1);
    const at = (d: number, hour: number): number => outdoorTempC({ ...colony, day: d, hour });
    expect(Math.abs(at(16, 0) - at(15, 23.99))).toBeLessThan(0.1);
    expect(Math.abs(at(6, 0) - at(5, 23.99))).toBeLessThan(0.1);
    expect(at(10, 15)).toBeCloseTo(BALANCE.autumnTempC + BALANCE.tempAmplitudeC, 5);
  });
});
