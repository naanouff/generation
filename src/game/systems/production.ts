import { BALANCE } from '../balance';
import { seasonForDay, type Season } from '../clock';
import type { Colony, Job } from '../colony';
import { resolveModifiers } from '../kernel/modifiers';
import { eatRations, workYield } from './needs';
import { rngInt, type Rng } from '../rng';

export function gatheringYield(season: Season): number {
  if (season === 'lateSummer') return BALANCE.gatherSummer;
  if (season === 'autumn') return BALANCE.gatherAutumn;
  return BALANCE.gatherWinter;
}

export function woodYield(snow: boolean): number {
  return snow ? BALANCE.woodYieldSnow : BALANCE.woodYield;
}

export function fireWoodCost(season: Season, coldSnap: boolean): number {
  const base =
    season === 'lateSummer'
      ? BALANCE.fireWoodSummer
      : season === 'autumn'
        ? BALANCE.fireWoodAutumn
        : BALANCE.fireWoodWinter;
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
  if (job === 'drying') return BALANCE.dryerBatch * yieldSum;
  return yieldSum;
}

export function gather(colony: Colony, season: Season): Colony {
  const gained = gatheringYield(season) * assignedYield(colony, 'gathering');
  return {
    ...colony,
    stocks: { ...colony.stocks, fresh: colony.stocks.fresh + gained },
  };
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
  return {
    ...colony,
    rng,
    stocks: { ...colony.stocks, fresh: colony.stocks.fresh + gained },
  };
}

export function chopWood(colony: Colony, snow: boolean): Colony {
  const gained = woodYield(snow) * assignedYield(colony, 'wood');
  return {
    ...colony,
    stocks: { ...colony.stocks, wood: colony.stocks.wood + gained },
  };
}

export function dry(colony: Colony): Colony {
  if (!resolveModifiers(colony).unlockedJobs.has('drying')) return colony;
  const batch = BALANCE.dryerBatch * assignedYield(colony, 'drying');
  const converted = Math.min(colony.stocks.fresh, batch);
  return {
    ...colony,
    stocks: {
      ...colony.stocks,
      fresh: colony.stocks.fresh - converted,
      dried: colony.stocks.dried + converted,
    },
  };
}

export function consumeFood(colony: Colony): Colony {
  return eatRations(colony);
}

export function spoilFresh(colony: Colony): Colony {
  return {
    ...colony,
    stocks: {
      ...colony.stocks,
      fresh: colony.stocks.fresh * (1 - BALANCE.freshSpoilRate),
    },
  };
}

export function burnFire(colony: Colony, fireWoodFactor: number): { colony: Colony; fireLit: boolean } {
  const cost = fireWoodCost(seasonForDay(colony.day), false) * fireWoodFactor;
  if (colony.stocks.wood + 1e-9 < cost) {
    return { colony: { ...colony, fireLit: false }, fireLit: false };
  }
  return {
    colony: {
      ...colony,
      fireLit: true,
      stocks: { ...colony.stocks, wood: colony.stocks.wood - cost },
    },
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
