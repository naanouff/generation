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
import { tendedPeople } from './illness';
import { countCraft, toolYield } from './knowledge';
import { eatRations, workYield } from './needs';
import { fishYield, gatheringYield, stepHarvesting } from './harvesting';
import { expectedMeatPerDay } from './hunting';

export { gatheringYield };

export function woodYield(snow: boolean): number {
  return snow ? BALANCE.woodYieldSnow : BALANCE.woodYield;
}

export function fireWoodCost(season: Season, coldSnap: boolean): number {
  const source = structureDef('campfire')?.heatSource;
  const base = source?.dailyFuelBySeason[season] ?? seasonalFuelFallback(season);
  return coldSnap ? base * BALANCE.coldSnapFireFactor : base;
}

export function assignedYield(colony: Colony, job: Colony['people'][number]['job']): number {
  return colony.people
    .filter((person) => person.job === job)
    .reduce((sum, person) => sum + workYield(person), 0);
}

export function estimateJobDailyGain(colony: Colony, job: Job): number {
  const modifiers = resolveModifiers(colony);
  if (modifiers.blockedJobs.has(job)) return 0;
  if (!modifiers.unlockedJobs.has(job)) return 0;
  if (job === 'care') return tendedPeople(colony).length;
  const yieldSum = assignedYield(colony, job);
  const season = seasonForDay(colony.day);
  if (job === 'gathering') return gatheringYield(season) * yieldSum;
  if (job === 'fishing') return fishYield(season) * yieldSum;
  if (job === 'hunting') return expectedMeatPerDay(colony) * yieldSum;
  if (job === 'wood') {
    const snow = season === 'winter' || modifiers.weatherOverride === 'snow';
    return woodYield(snow) * toolYield(colony) * yieldSum;
  }
  if (job === 'stone') {
    const snow = season === 'winter' || modifiers.weatherOverride === 'snow';
    return (snow ? BALANCE.stoneYieldSnow : BALANCE.stoneYield) * toolYield(colony) * yieldSum;
  }
  if (job === 'drying') {
    const preserve = workshopRecipe(colony, job)?.preserve;
    if (!preserve) return 0;
    const stocks = stocksOf(colony);
    const ready = preserve.from.reduce((sum, id) => sum + stocks[id] * RESOURCE_DEFS[id].rationValue, 0);
    return Math.min(preserve.rations * yieldSum, ready);
  }
  if (job === 'water') {
    return (workshopRecipe(colony, job)?.outputs?.water ?? BALANCE.riverWater) * yieldSum;
  }
  const recipe = workshopRecipe(colony, job);
  if (recipe) {
    const runs = runsOf(colony, recipe, yieldSum);
    return amountsOf(recipe.outputs).reduce((sum, [, amount]) => sum + amount * runs, 0);
  }
  return yieldSum;
}

export function gather(colony: Colony, _season: Season): Colony {
  return stepHarvesting(colony, 1);
}

export function chopWood(colony: Colony, _snow: boolean): Colony {
  return colony;
}

/** L’eau de la rivière et les ateliers, pour une part de journée : qui change de poste ne rend que ses heures. */
export function stepWorkshops(colony: Colony, workDayFraction: number): Colony {
  if (workDayFraction <= 0) return colony;
  return runWorkshops(carryRiverWater(colony, workDayFraction), workDayFraction);
}

export function runWorkshops(colony: Colony, days = 1): Colony {
  let next = colony;
  for (const job of JOBS) {
    const recipe = workshopRecipe(next, job);
    if (recipe) next = runRecipe(next, recipe, assignedYield(next, job) * days);
  }
  return next;
}

export function carryRiverWater(colony: Colony, days = 1): Colony {
  if (workshopRecipe(colony, 'water')) return colony;
  const carried = assignedYield(colony, 'water') * days;
  if (carried <= 0) return colony;
  return countCraft(addStock(colony, 'water', BALANCE.riverWater * carried), 'bankDays', carried);
}

function runRecipe(colony: Colony, recipe: WorkshopRecipe, yieldSum: number): Colony {
  const runs = runsOf(colony, recipe, yieldSum);
  let next = colony;
  for (const [resource, amount] of amountsOf(recipe.inputs)) next = takeStock(next, resource, amount * runs);
  for (const [resource, amount] of amountsOf(recipe.outputs)) next = addStock(next, resource, amount * runs);
  if (recipe.preserve) next = preserveFood(next, recipe.preserve, runs);
  return next;
}

/** Les journées de travail que les réserves permettent. */
function runsOf(colony: Colony, recipe: WorkshopRecipe, yieldSum: number): number {
  const stocks = stocksOf(colony);
  return amountsOf(recipe.inputs).reduce(
    (limit, [resource, amount]) => Math.min(limit, stocks[resource] / amount),
    yieldSum
  );
}

function preserveFood(
  colony: Colony,
  { from, into, rations }: NonNullable<WorkshopRecipe['preserve']>,
  runs: number
): Colony {
  let next = colony;
  let wanted = rations * runs;
  for (const resource of from) {
    const taken = Math.min(wanted, stocksOf(next)[resource] * RESOURCE_DEFS[resource].rationValue);
    if (taken <= 0) continue;
    next = takeStock(next, resource, taken / RESOURCE_DEFS[resource].rationValue);
    next = addStock(next, into, taken / RESOURCE_DEFS[into].rationValue);
    wanted -= taken;
  }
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

export function spoilFood(colony: Colony): Colony {
  return {
    ...colony,
    structures: colony.structures.map((structure) => {
      if (structure.state !== 'standing' || !structure.stored) return structure;
      const def = structureDef(structure.kind);
      if (!def || !isStorageArchetype(def)) return structure;
      const { acceptedResources, spoilFactor } = def.storage;
      const stored = { ...structure.stored };
      for (const id of acceptedResources) {
        const rate = RESOURCE_DEFS[id].spoilRatePerDay;
        if (rate > 0 && stored[id]) stored[id] *= 1 - rate * spoilFactor;
      }
      return { ...structure, stored };
    }),
  };
}

export function burnFire(colony: Colony, fireWoodFactor: number, kept = false): { colony: Colony; fireLit: boolean } {
  const fire = fireOf(colony);
  if (!fire) return { colony, fireLit: false };
  const fuel = (structureDef(fire.kind)?.heatSource?.fuelResource ?? 'wood') as ResourceId;
  const wanted = fireWoodCost(seasonForDay(colony.day), false) * fireWoodFactor;
  const cost = kept ? Math.min(wanted, stocksOf(colony)[fuel]) : wanted;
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
  spoilFood,
  gather,
  chopWood,
  runWorkshops,
  burnFire,
};

function seasonalFuelFallback(season: Season): number {
  if (season === 'lateSummer') return BALANCE.fireWoodSummer;
  if (season === 'autumn') return BALANCE.fireWoodAutumn;
  if (season === 'spring') return BALANCE.fireWoodSpring;
  return BALANCE.fireWoodWinter;
}
