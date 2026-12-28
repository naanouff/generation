import { BALANCE } from '../balance';
import { seasonForDay } from '../clock';
import type { Colony } from '../colony';
import type { EventSink, VegetationChange } from '../kernel/events';
import { growthRate, plantLife } from '../model/plants';
import { resourceNodeDef, type ResourceNodeInstance, type ResourceNodeKind } from '../model/resourceNodes';
import { createValleyResourceNodes } from '../model/valleyNodesPreset';
import { createRng, nextRng } from '../rng';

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
      if (deathDay(colony.seed, node.id, plant.deathChance) !== colony.day) return [node];
      note(node.kind, 'died');
      return [{ ...node, diedOn: colony.day, remaining: node.remaining * BALANCE.deadTreeWood }];
    }
    return [grown(node, rate / plant.growDays)];
  });

  const sprouts = rate > 0 ? sproutsOf(colony) : [];
  for (const sprout of sprouts) note(sprout.kind, 'sprouted');
  for (const entry of tally.values()) emit({ type: 'vegetationChanged', ...entry, day: colony.day });
  return { ...colony, resourceNodes: [...living, ...sprouts] };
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
    .filter((node) => roll(colony.seed, `${node.id}:${colony.day}`) < BALANCE.sproutChance)
    .filter((node) => !builtOver(colony, node))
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

/** Le jour où un vieil arbre meurt, ou null s’il passe la partie. */
export function deathDay(seed: number, id: string, chance: number): number | null {
  if (roll(seed, `${id}:life`) >= chance) return null;
  const span = BALANCE.lastTreeDeathDay - BALANCE.firstTreeDeathDay + 1;
  return BALANCE.firstTreeDeathDay + Math.floor(roll(seed, `${id}:death`) * span);
}

function roll(seed: number, key: string): number {
  let hash = 2166136261 ^ seed;
  for (let index = 0; index < key.length; index += 1) hash = Math.imul(hash ^ key.charCodeAt(index), 16777619);
  return nextRng(createRng(hash >>> 0)).value;
}
