import { BALANCE } from '../balance';
import {
  stocksOf,
  takeStock,
  withFireLit,
  type Colony,
  type HealthCause,
  type HealthToll,
  type Person,
} from '../colony';
import { livingPeople } from '../colony';
import { resolveModifiers } from '../kernel/modifiers';
import { AGE_CLASS_DEFS } from '../model/inhabitants';
import { FOOD_IDS, rationsIn, RESOURCE_DEFS } from '../model/resources';
import { dailyHealing, noteMeal } from './diet';
import { isAtEase, isExhausted } from './fatigue';
import { feltTempC } from './thermal';

export function dailyRationNeed(person: Person, colony?: Colony): number {
  if (!person.alive) return 0;
  const plan = colony ? resolveModifiers(colony).rationPlan : null;
  if (plan) return plan.intake;
  return AGE_CLASS_DEFS[person.age].dailyRation;
}

type Needs = Pick<Person, 'hunger' | 'thirst' | 'cold'>;

/** À partir d’ici, la faim coupe le travail en deux. */
export function hungerSlows({ hunger }: Pick<Needs, 'hunger'>): boolean {
  return hunger > BALANCE.hungerYieldThreshold;
}

export function thirstSlows({ thirst }: Pick<Needs, 'thirst'>): boolean {
  return thirst > BALANCE.thirstYieldThreshold;
}

/** À partir d’ici, la faim prend de la santé chaque jour. */
export function hungerHurts({ hunger }: Pick<Needs, 'hunger'>): boolean {
  return hunger >= BALANCE.hungerHealthThreshold;
}

export function thirstHurts({ thirst }: Pick<Needs, 'thirst'>): boolean {
  return thirst >= BALANCE.thirstHealthThreshold;
}

export function coldHurts({ cold }: Pick<Needs, 'cold'>): boolean {
  return cold > BALANCE.coldHealthThreshold;
}

export function workYield(person: Person): number {
  if (!person.alive) return 0;
  const age = AGE_CLASS_DEFS[person.age];
  if (!age.canWork || person.illness) return 0;
  if (hungerSlows(person) || thirstSlows(person)) return age.workYield / 2;
  return isExhausted(person) ? age.workYield * BALANCE.fatigueYieldFactor : age.workYield;
}

export function applyNeedsForHours(colony: Colony, hours: number): Colony {
  if (hours <= 0) return colony;
  let day = colony.day;
  let hour = colony.hour;
  let people = colony.people;
  let remaining = hours;

  const hungerRise = BALANCE.hungerWhenStarving * (hours / 24);
  people = people.map((person) =>
    person.alive ? { ...person, hunger: clampNeed(person.hunger + hungerRise) } : person
  );

  while (remaining > 1e-9) {
    const step = Math.min(0.25, remaining);
    people = applyNeedsStep({ ...colony, day, hour, people }, step);
    hour += step;
    if (hour >= 24) {
      hour -= 24;
      day += 1;
    }
    remaining -= step;
  }

  return { ...colony, people };
}

function applyNeedsStep(colony: Colony, hours: number): Colony['people'] {
  const dayFraction = hours / 24;

  return colony.people.map((person) => {
    if (!person.alive) return person;
    const felt = feltTempC(colony, person);
    const deficit = Math.max(0, BALANCE.comfortTempC - felt);
    const cold =
      deficit > 0
        ? clampNeed(person.cold + deficit * BALANCE.coldPerDegree * dayFraction)
        : clampNeed(person.cold - BALANCE.coldRecover * dayFraction);
    const hunger = person.hunger;
    const lethal = hungerHurts(person) || coldHurts({ cold });
    const wearPerPoint = lethal ? 0 : (BALANCE.healthRecover / BALANCE.hungerWhenStarving) * dayFraction;
    const heat = Math.max(0, felt - BALANCE.heatStressC) * BALANCE.heatHealthPerDegree * dayFraction;
    return hurt({ ...person, hunger, cold }, { hunger: hunger * wearPerPoint, cold: cold * wearPerPoint, heat }, colony.day);
  });
}

/** Un repas couvre la ration du jour ; chaque aliment y compte pour ce qu’il nourrit, pas pour son volume. */
export function eatRations(colony: Colony, _days = 1): Colony {
  const before = stocksOf(colony);
  const left = { ...before };
  const plan = resolveModifiers(colony).rationPlan;
  const people = colony.people.map((person) => {
    if (!person.alive) return person;
    const need = dailyRationNeed(person, colony);
    let missing = need;
    for (const food of FOOD_IDS) {
      const { rationValue } = RESOURCE_DEFS[food];
      const taken = Math.min(left[food], missing / rationValue);
      left[food] -= taken;
      missing -= taken * rationValue;
    }
    const share = 1 - Math.max(0, missing) / need;
    let hunger = Math.max(0, person.hunger - BALANCE.hungerRecover * share);
    if (plan) hunger = Math.min(100, hunger + plan.hungerRise * share);
    return { ...person, hunger };
  });

  const eaten = FOOD_IDS.map((food) => [food, before[food] - left[food]] as const);
  return eaten.reduce((next, [food, amount]) => takeStock(next, food, amount), noteMeal({ ...colony, people }, eaten));
}

/** Prend `rations` dans la réserve, l’aliment qui se gâte le plus vite d’abord. */
export function takeRations(colony: Colony, rations: number): Colony {
  let missing = rations;
  return FOOD_IDS.reduce((next, food) => {
    const { rationValue } = RESOURCE_DEFS[food];
    const taken = Math.min(stocksOf(next)[food], missing / rationValue);
    missing -= taken * rationValue;
    return takeStock(next, food, taken);
  }, colony);
}

export function drinkWater(colony: Colony): Colony {
  let water = stocksOf(colony).water;
  const before = water;
  const people = colony.people.map((person) => {
    if (!person.alive) return person;
    const need = AGE_CLASS_DEFS[person.age].dailyWater;
    const taken = Math.min(water, need);
    water -= taken;
    const missing = 1 - taken / need;
    const thirst = clampNeed(
      missing > 1e-9
        ? person.thirst + BALANCE.thirstRise * missing
        : person.thirst - BALANCE.thirstRecover
    );
    return { ...person, thirst };
  });
  return takeStock({ ...colony, people }, 'water', before - water);
}

export function tickHealth(colony: Colony): Colony {
  const healing = dailyHealing(colony);
  return {
    ...colony,
    people: colony.people.map((person) => {
      if (!person.alive) return person;
      if (isAtEase(person)) return healed(person, person.illness ? Math.min(healing, BALANCE.healthRecoverSingle) : healing);
      return hurt(person, {
        hunger: hungerHurts(person) ? BALANCE.hungerHealthLoss : 0,
        thirst: thirstHurts(person) ? BALANCE.thirstHealthLoss : 0,
        cold: coldHurts(person) ? BALANCE.coldHealthLoss : 0,
      }, colony.day);
    }),
  };
}

export function applyCold(colony: Colony, fireLit: boolean): Colony {
  return withFireLit(colony, fireLit);
}

/** Ce qui explique le plus la santé qui lui manque, ou null si rien ne lui manque. */
export function mainHealthCause(person: Person): HealthCause | null {
  const [worst] = (Object.entries(person.wounds) as Array<[HealthCause, number]>).sort(
    (left, right) => right[1] - left[1]
  );
  return worst && worst[1] > 0 ? worst[0] : null;
}

/** La vieillesse emporte quelqu’un qui avait encore de la santé ; tout le reste passe par elle. Qui est parti n’est pas mort. */
export function deathCause(person: Person): HealthCause | 'age' | null {
  if (person.leftOn !== null) return null;
  return !person.alive && person.health > 0 ? 'age' : mainHealthCause(person);
}

export const applyNeeds = {
  workYield,
  tickHealth,
};

/** La plus légère guérit d’abord : la faim de chaque jour s’efface, et ce qui a vraiment blessé reste la cause. */
function healed(person: Person, amount: number): Person {
  const health = clampNeed(person.health + amount);
  const wounds = { ...person.wounds };
  let healing = health - person.health;
  for (const cause of (Object.keys(wounds) as HealthCause[]).sort((left, right) => wounds[left] - wounds[right])) {
    const closed = Math.min(wounds[cause], healing);
    wounds[cause] -= closed;
    healing -= closed;
  }
  return { ...person, health, wounds: health >= 100 ? woundsFor(health, wounds) : wounds };
}

/** Répartit la santé qui manque entre les causes, dans les proportions données. */
export function woundsFor(health: number, causes: HealthToll): HealthToll {
  const total = Object.values(causes).reduce((sum, amount) => sum + amount, 0);
  const share = total > 0 ? (100 - health) / total : 0;
  return Object.fromEntries(Object.entries(causes).map(([cause, amount]) => [cause, amount * share])) as HealthToll;
}

export function hurt(person: Person, losses: Partial<HealthToll>, day: number): Person {
  const toll = { ...person.toll };
  const wounds = { ...person.wounds };
  let health = person.health;
  for (const [cause, loss] of Object.entries(losses) as Array<[HealthCause, number]>) {
    toll[cause] += loss;
    wounds[cause] += loss;
    health -= loss;
  }
  health = clampNeed(health);
  const alive = health > 0;
  return { ...person, toll, wounds, health, alive, diedOn: alive ? null : day };
}

function clampNeed(value: number): number {
  return Math.max(0, Math.min(100, value));
}

/** Ce que le camp boira au prochain soir. */
export function dailyWaterNeed(colony: Colony): number {
  return livingPeople(colony).reduce((sum, person) => sum + AGE_CLASS_DEFS[person.age].dailyWater, 0);
}

/** Vrai quand la réserve ne donnera pas à boire à tous ce soir. */
export function lacksWater(colony: Colony): boolean {
  return stocksOf(colony).water < dailyWaterNeed(colony) - 1e-6;
}

export function totalRations(colony: Colony): number {
  return rationsIn(stocksOf(colony));
}

export function livingCount(colony: Colony): number {
  return livingPeople(colony).length;
}
