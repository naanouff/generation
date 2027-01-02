import { BALANCE } from '../balance';
import { firstDayOfYear, seasonForDay, yearOf } from '../clock';
import type { Colony } from '../colony';
import type { EventSink, VegetationChange } from '../kernel/events';
import { growthRate, isTree, plantLife } from '../model/plants';
import { resourceNodeDef, type ResourceNodeInstance, type ResourceNodeKind } from '../model/resourceNodes';
import { createValleyResourceNodes } from '../model/valleyNodesPreset';
import { rollFor } from '../rng';
import { keepsStump, onClearedGround } from './clearing';
import { isBareBank } from './lowFire';
import { countInValley } from './valleyTally';

/** Un jour de vie végétale : ce qui pousse, ce qui meurt, ce qui tombe, ce qui germe. */
export function growVegetation(colony: Colony, emit: EventSink['emit'] = () => undefined): Colony {
  const rate = growthRate(seasonForDay(colony.day));
  const tally = new Map<string, { kind: ResourceNodeKind; change: VegetationChange; count: number }>();
  const note = (kind: ResourceNodeKind, change: VegetationChange): void => {
    const key = `${kind}:${change}`;
    const entry = tally.get(key) ?? { kind, change, count: 0 };
    tally.set(key, { ...entry, count: entry.count + 1 });
  };

  const living = colony.resourceNodes.flatMap((node): ResourceNodeInstance[] => {
    // Un défrichage abandonné : la souche s’en va, et la place peut regermer.
    if (node.kind === 'stump' && !isBareBank(colony, node) && !keepsStump(colony, node)) return [];
    const plant = plantLife(node.kind);
    if (!plant) return [node];
    if (node.diedOn !== null) {
      if (colony.day - node.diedOn < plant.standsDeadDays) return [node];
      if (!plant.annual) note(node.kind, 'fell');
      return [];
    }
    if (plant.annual && seasonForDay(colony.day) === 'winter') {
      note(node.kind, 'froze');
      return [{ ...node, diedOn: colony.day }];
    }
    if (node.growth >= 1) {
      if (deathDay(colony.seed, node.id, plant.deathChance, yearOf(colony.day)) !== colony.day) return [node];
      note(node.kind, 'died');
      return [{ ...node, diedOn: colony.day, remaining: node.remaining * BALANCE.deadTreeWood }];
    }
    return [grown(node, rate / plant.growDays)];
  });

  const sprouts = rate > 0 ? sproutsOf(colony) : [];
  for (const sprout of sprouts) note(sprout.kind, 'sprouted');
  for (const entry of tally.values()) emit({ type: 'vegetationChanged', ...entry, day: colony.day });
  const trees = (change: VegetationChange): number =>
    [...tally.values()].reduce((sum, entry) => sum + (entry.change === change && isTree(entry.kind) ? entry.count : 0), 0);
  const next = countInValley({ ...colony, resourceNodes: [...living, ...sprouts] }, 'treesSprouted', trees('sprouted'));
  return countInValley(next, 'treesDied', trees('died'));
}

function grown(node: ResourceNodeInstance, step: number): ResourceNodeInstance {
  const { maxAmount } = resourceNodeDef(node.kind);
  const growth = Math.min(1, node.growth + step);
  const gained = (growth - node.growth) * maxAmount;
  return { ...node, growth, remaining: Math.min(maxAmount, node.remaining + gained) };
}

/** Une place vide regerme un jour au hasard, si personne n’a bâti dessus. */
function sproutsOf(colony: Colony): ResourceNodeInstance[] {
  const present = new Set(colony.resourceNodes.map((node) => node.id));
  return createValleyResourceNodes()
    .filter((node) => plantLife(node.kind)?.resprouts && !present.has(node.id))
    .filter((node) => rollFor(colony.seed, `${node.id}:${colony.day}`) < BALANCE.sproutChance)
    .filter((node) => !builtOver(colony, node) && !onClearedGround(colony, node) && !isBareBank(colony, node))
    .map((node) => ({
      ...node,
      growth: BALANCE.sproutGrowth,
      remaining: resourceNodeDef(node.kind).maxAmount * BALANCE.sproutGrowth,
    }));
}

function builtOver(colony: Colony, node: ResourceNodeInstance): boolean {
  return colony.structures.some(
    (structure) =>
      Math.hypot(structure.position.x - node.position.x, structure.position.z - node.position.z) < BALANCE.sproutClearance
  );
}

/** Le jour où un vieil arbre meurt cette année-là, ou null s’il la passe. */
export function deathDay(seed: number, id: string, chance: number, year = 1): number | null {
  const key = year === 1 ? id : `${id}:${year}`;
  if (rollFor(seed, `${key}:life`) >= chance) return null;
  const first = year === 1 ? BALANCE.firstTreeDeathDay : firstDayOfYear(year);
  const last = year === 1 ? BALANCE.lastTreeDeathDay : firstDayOfYear(year + 1) - 1;
  return first + Math.floor(rollFor(seed, `${key}:death`) * (last - first + 1));
}
