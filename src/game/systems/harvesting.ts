import { BALANCE } from '../balance';
import { seasonForDay, type Season } from '../clock';
import { addStock, storageSpaceOf, type Colony } from '../colony';
import type { Job } from '../model/inhabitants';
import {
  nodeIsHarvestable,
  resourceNodeDef,
  type ResourceNodeInstance,
} from '../model/resourceNodes';
import { createValleyResourceNodes } from '../model/valleyNodesPreset';
import { isTree, plantLife } from '../model/plants';
import { resolveModifiers } from '../kernel/modifiers';
import { onClearedGround } from './clearing';
import { countCraft, toolYield } from './knowledge';
import { workYield } from './needs';
import { countInValley } from './valleyTally';

/** Le camp épuise sa rive avant de traverser, sauf ordre du joueur. */
const FAR_BANK_DETOUR = 100;

export function selectHarvestTarget(
  colony: Colony,
  job: Job,
  season: Season
): ResourceNodeInstance | null {
  // Un seul passage, sans tri : le plus proche reste la cible jusqu’à ce qu’il soit vide.
  let nearest: ResourceNodeInstance | null = null;
  let shortest = Infinity;
  for (const node of colony.resourceNodes) {
    if (resourceNodeDef(node.kind).job !== job || !nodeIsHarvestable(node, season)) continue;
    if (node.id === colony.priorityNodeId) return node;
    const trip = tripLength(node);
    if (trip >= shortest) continue;
    nearest = node;
    shortest = trip;
  }
  return nearest;
}

export function harvestNode(colony: Colony, nodeId: string, amount: number): Colony {
  const node = colony.resourceNodes.find((entry) => entry.id === nodeId);
  if (!node || amount <= 0) return colony;
  const def = resourceNodeDef(node.kind);
  const space = storageSpaceOf(colony, def.resource);
  const taken = Math.min(amount, node.remaining, space);
  if (taken <= 0) return colony;
  // A float residue would keep an emptied bush harvestable, and hold every gatherer on it.
  const left = node.remaining - taken;
  const remaining = left <= 1e-9 ? 0 : left;
  const gained = addStock(colony, def.resource, taken);
  const stocked = def.resource === 'wood' || def.resource === 'stone' ? countCraft(gained, def.resource, taken) : gained;
  if (remaining === 0 && (def.regrowth === 'none' || def.regrowth.hideWhenEmpty)) {
    return {
      ...(isTree(node.kind) && node.diedOn === null ? countInValley(stocked, 'treesFelled') : stocked),
      resourceNodes: stocked.resourceNodes.filter((entry) => entry.id !== nodeId),
      priorityNodeId: stocked.priorityNodeId === nodeId ? null : stocked.priorityNodeId,
    };
  }
  return {
    ...stocked,
    resourceNodes: stocked.resourceNodes.map((entry) =>
      entry.id === nodeId ? { ...entry, remaining } : entry
    ),
  };
}

export function stepHarvesting(colony: Colony, workDayFraction: number): Colony {
  if (workDayFraction <= 0 || colony.outcome !== 'playing') return colony;
  const season = seasonForDay(colony.day);
  const modifiers = resolveModifiers(colony);
  let next = colony;
  const snow = season === 'winter' || modifiers.weatherOverride === 'snow';
  const tool = toolYield(next);
  next = harvestJob(next, 'wood', tool * (snow ? BALANCE.woodYieldSnow : BALANCE.woodYield) * jobYield(next, 'wood') * workDayFraction, season);
  next = harvestJob(next, 'gathering', gatheringYield(season) * jobYield(next, 'gathering') * workDayFraction, season);
  next = addStock(next, 'fish', fishYield(season) * jobYield(next, 'fishing') * workDayFraction);
  next = harvestJob(next, 'stone', tool * (snow ? BALANCE.stoneYieldSnow : BALANCE.stoneYield) * jobYield(next, 'stone') * workDayFraction, season);
  return next;
}

/** Les nids regagnent des œufs chaque nuit, tant que la saison le permet. */
export function regrowNodes(colony: Colony): Colony {
  const season = seasonForDay(colony.day);
  const resourceNodes = colony.resourceNodes.map((node) => {
    const { regrowth, maxAmount } = resourceNodeDef(node.kind);
    if (regrowth === 'none' || !regrowth.perDay || !regrowth.activeSeasons.includes(season)) return node;
    return { ...node, remaining: Math.min(maxAmount, node.remaining + regrowth.perDay) };
  });
  return { ...colony, resourceNodes };
}

export function refreshSeasonalNodes(colony: Colony, season: Season): Colony {
  const kept = colony.resourceNodes.filter((node) => {
    const def = resourceNodeDef(node.kind);
    if (def.regrowth === 'none') return true;
    if (def.regrowth.hideWhenEmpty && node.remaining <= 0) return false;
    return true;
  });
  const present = new Set(kept.map((node) => node.id));
  const restored = createValleyResourceNodes()
    .filter((node) => {
      const def = resourceNodeDef(node.kind);
      return def.regrowth !== 'none' && def.regrowth.refillOnSeason === season && !present.has(node.id) && !onClearedGround(colony, node);
    })
    .map((node) => ({ ...node, remaining: resourceNodeDef(node.kind).maxAmount, active: true }));

  const resourceNodes = [...kept, ...restored].map((node) => {
    const def = resourceNodeDef(node.kind);
    if (def.regrowth === 'none') return node;
    if (def.regrowth.refillOnSeason === season) {
      const growth = plantLife(node.kind) ? BALANCE.mushroomFirstGrowth : 1;
      return { ...node, remaining: def.maxAmount, active: true, growth };
    }
    if (!def.regrowth.activeSeasons.includes(season)) {
      return { ...node, active: def.kind === 'berry_bush' };
    }
    return { ...node, active: true };
  });
  return { ...colony, resourceNodes };
}

function harvestJob(colony: Colony, job: Job, amount: number, season: Season): Colony {
  let next = colony;
  let left = amount;
  while (left > 1e-9) {
    const target = selectHarvestTarget(next, job, season);
    if (!target) break;
    const before = left;
    const space = storageSpaceOf(next, resourceNodeDef(target.kind).resource);
    const take = Math.min(left, target.remaining, space);
    if (take <= 1e-9) break;
    next = harvestNode(next, target.id, take);
    left -= take;
    if (left >= before - 1e-12) break;
  }
  return next;
}

function jobYield(colony: Colony, job: Job): number {
  return colony.people
    .filter((person) => person.job === job)
    .reduce((sum, person) => sum + workYield(person), 0);
}

export function gatheringYield(season: Season): number {
  if (season === 'spring') return BALANCE.gatherSpring;
  if (season === 'lateSummer') return BALANCE.gatherSummer;
  if (season === 'autumn') return BALANCE.gatherAutumn;
  return BALANCE.gatherWinter;
}

/** La rivière ne s’épuise pas : seule la saison change la prise. L’hiver, on pêche sous la glace. */
export function fishYield(season: Season): number {
  if (season === 'spring') return BALANCE.fishSpring;
  if (season === 'lateSummer') return BALANCE.fishSummer;
  if (season === 'autumn') return BALANCE.fishAutumn;
  return BALANCE.fishWinter;
}

function tripLength(node: ResourceNodeInstance): number {
  const detour = node.farBank ? FAR_BANK_DETOUR : 0;
  return Math.hypot(node.position.x, node.position.z) + detour;
}
