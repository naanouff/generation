import { BALANCE } from '../balance';
import { seasonForDay, type Season } from '../clock';
import {
  addStock,
  fireOf,
  JOBS,
  standingStructures,
  stocksOf,
  takeStock,
  withFireLit,
  type Colony,
  type Job,
} from '../colony';
import { resolveModifiers } from '../kernel/modifiers';
import { RESOURCE_DEFS, type ResourceAmounts, type ResourceId } from '../model/resources';
import { isStorageArchetype, structureDef, type WorkshopRecipe } from '../model/structures';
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
  if (job === 'drying') return (workshopRecipe(colony, job)?.outputs?.dried ?? 0) * yieldSum;
  if (job === 'water') {
    return (workshopRecipe(colony, job)?.outputs?.water ?? BALANCE.riverWater) * yieldSum;
  }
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

export function runWorkshops(colony: Colony): Colony {
  let next = colony;
  for (const job of JOBS) {
    const recipe = workshopRecipe(next, job);
    if (recipe) next = runRecipe(next, recipe, assignedYield(next, job));
  }
  return next;
}

export function carryRiverWater(colony: Colony): Colony {
  if (workshopRecipe(colony, 'water')) return colony;
  return addStock(colony, 'water', BALANCE.riverWater * assignedYield(colony, 'water'));
}

function runRecipe(colony: Colony, recipe: WorkshopRecipe, yieldSum: number): Colony {
  const stocks = stocksOf(colony);
  const inputs = amountsOf(recipe.inputs);
  const runs = inputs.reduce(
    (limit, [resource, amount]) => Math.min(limit, stocks[resource] / amount),
    yieldSum
  );
  let next = colony;
  for (const [resource, amount] of inputs) next = takeStock(next, resource, amount * runs);
  for (const [resource, amount] of amountsOf(recipe.outputs)) next = addStock(next, resource, amount * runs);
  return next;
}

function workshopRecipe(colony: Colony, job: Job): WorkshopRecipe | undefined {
  for (const structure of standingStructures(colony)) {
    const workshop = structureDef(structure.kind)?.workshop;
    if (workshop?.job === job && workshop.recipe) return workshop.recipe;
  }
  return undefined;
}

function amountsOf(amounts: Partial<ResourceAmounts> = {}): Array<[ResourceId, number]> {
  return (Object.entries(amounts) as Array<[ResourceId, number]>).filter(([, amount]) => amount > 0);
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
  if (!fire) return { colony, fireLit: false };
  const fuel = (structureDef(fire.kind)?.heatSource?.fuelResource ?? 'wood') as ResourceId;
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
  runWorkshops,
  burnFire,
};

function seasonalFuelFallback(season: Season): number {
  if (season === 'lateSummer') return BALANCE.fireWoodSummer;
  if (season === 'autumn') return BALANCE.fireWoodAutumn;
  return BALANCE.fireWoodWinter;
}
