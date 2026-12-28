import { BALANCE } from '../balance';
import { seasonForDay, type Season } from '../clock';
import {
  addStock,
  fireOf,
  stocksOf,
  takeStock,
  withFireLit,
  type Colony,
  type Job,
} from '../colony';
import { resolveModifiers } from '../kernel/modifiers';
import { RESOURCE_DEFS, type ResourceId } from '../model/resources';
import { isStorageArchetype, structureDef } from '../model/structures';
import { eatRations, workYield } from './needs';
import { rngInt, type Rng } from '../rng';
import { stepHarvesting } from './harvesting';

export function gatheringYield(season: Season): number {
  if (season === 'lateSummer') return BALANCE.gatherSummer;
  if (season === 'autumn') return BALANCE.gatherAutumn;
  return BALANCE.gatherWinter;
}

export function woodYield(snow: boolean): number {
  return snow ? BALANCE.woodYieldSnow : BALANCE.woodYield;
}

export function fireWoodCost(season: Season, coldSnap: boolean): number {
  const source = structureDef('campfire')?.heatSource;
  const base = source?.dailyFuelBySeason[season] ?? seasonalFuelFallback(season);
  return coldSnap ? base * BALANCE.coldSnapFireFactor : base;
}

export function huntingYield(
  rng: Rng,
  season: Season,
  blocked: boolean
): { rng: Rng; amount: number } {
  if (blocked) return { rng, amount: 0 };
  const max = season === 'winter' ? BALANCE.huntWinterMax : BALANCE.huntMax;
  const rolled = rngInt(rng, BALANCE.huntMin, max);
  return { rng: rolled.rng, amount: rolled.value };
}

export function assignedYield(colony: Colony, job: Colony['people'][number]['job']): number {
  return colony.people
    .filter((person) => person.job === job)
    .reduce((sum, person) => sum + workYield(person), 0);
}

export function estimateJobDailyGain(colony: Colony, job: Job): number {
  const modifiers = resolveModifiers(colony);
  if (modifiers.blockedJobs.has(job)) return 0;
  if (job === 'drying' && !modifiers.unlockedJobs.has('drying')) return 0;
  const yieldSum = assignedYield(colony, job);
  const season = seasonForDay(colony.day);
  if (job === 'gathering') return gatheringYield(season) * yieldSum;
  if (job === 'hunting') return (season === 'winter' ? 2 : 3) * yieldSum;
  if (job === 'wood') {
    const snow = season === 'winter' || modifiers.weatherOverride === 'snow';
    return woodYield(snow) * yieldSum;
  }
  if (job === 'stone') {
    const snow = season === 'winter' || modifiers.weatherOverride === 'snow';
    return (snow ? BALANCE.stoneYieldSnow : BALANCE.stoneYield) * yieldSum;
  }
  if (job === 'drying') return dryerBatch(colony) * yieldSum;
  return yieldSum;
}

export function gather(colony: Colony, _season: Season): Colony {
  return stepHarvesting(colony, 1);
}

export function hunt(colony: Colony, season: Season, blocked: boolean): Colony {
  let rng = colony.rng;
  let gained = 0;
  for (const person of colony.people) {
    if (person.job !== 'hunting') continue;
    const rolled = huntingYield(rng, season, blocked);
    rng = rolled.rng;
    gained += rolled.amount * workYield(person);
  }
  return addStock({ ...colony, rng }, 'fresh', gained);
}

export function chopWood(colony: Colony, _snow: boolean): Colony {
  return colony;
}

export function dry(colony: Colony): Colony {
  if (!resolveModifiers(colony).unlockedJobs.has('drying')) return colony;
  const batch = dryerBatch(colony) * assignedYield(colony, 'drying');
  const converted = Math.min(stocksOf(colony).fresh, batch);
  return addStock(takeStock(colony, 'fresh', converted), 'dried', converted);
}

export function consumeFood(colony: Colony): Colony {
  return eatRations(colony);
}

export function spoilFresh(colony: Colony): Colony {
  const spoilRate = RESOURCE_DEFS.fresh.spoilRatePerDay;
  return {
    ...colony,
    structures: colony.structures.map((structure) => {
      if (structure.state !== 'standing' || !structure.stored) return structure;
      const def = structureDef(structure.kind);
      if (!def || !isStorageArchetype(def) || !def.storage.acceptedResources.includes('fresh')) {
        return structure;
      }
      const factor = def.storage.spoilFactor;
      const fresh = (structure.stored.fresh ?? 0) * (1 - spoilRate * factor);
      return { ...structure, stored: { ...structure.stored, fresh } };
    }),
  };
}

export function burnFire(colony: Colony, fireWoodFactor: number): { colony: Colony; fireLit: boolean } {
  const fire = fireOf(colony);
  const fuel = (structureDef(fire?.kind ?? 'campfire')?.heatSource?.fuelResource ?? 'wood') as ResourceId;
  const cost = fireWoodCost(seasonForDay(colony.day), false) * fireWoodFactor;
  if (stocksOf(colony)[fuel] + 1e-9 < cost) {
    return { colony: withFireLit(colony, false), fireLit: false };
  }
  return {
    colony: withFireLit(takeStock(colony, fuel, cost), true),
    fireLit: true,
  };
}

export const applyProduction = {
  consumeFood,
  spoilFresh,
  gather,
  hunt,
  chopWood,
  dry,
  burnFire,
};

function dryerBatch(colony: Colony): number {
  const dryer = colony.structures.find((structure) => structure.kind === 'dryer' && structure.state === 'standing');
  const recipe = dryer ? structureDef(dryer.kind)?.workshop?.recipe : structureDef('dryer')?.workshop?.recipe;
  return recipe?.outputs?.dried ?? BALANCE.dryerBatch;
}

function seasonalFuelFallback(season: Season): number {
  if (season === 'lateSummer') return BALANCE.fireWoodSummer;
  if (season === 'autumn') return BALANCE.fireWoodAutumn;
  return BALANCE.fireWoodWinter;
}
