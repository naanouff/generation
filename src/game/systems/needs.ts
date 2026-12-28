import { BALANCE } from '../balance';
import {
  stocksOf,
  takeStock,
  withFireLit,
  type Colony,
  type Person,
} from '../colony';
import { livingPeople } from '../colony';
import { resolveModifiers } from '../kernel/modifiers';
import { AGE_CLASS_DEFS } from '../model/inhabitants';
import { feltTempC } from './thermal';

export function dailyRationNeed(person: Person, colony?: Colony): number {
  if (!person.alive) return 0;
  const plan = colony ? resolveModifiers(colony).rationPlan : null;
  if (plan) return plan.intake;
  return AGE_CLASS_DEFS[person.age].dailyRation;
}

export function workYield(person: Person): number {
  if (!person.alive) return 0;
  const age = AGE_CLASS_DEFS[person.age];
  if (!age.canWork) return 0;
  const weakened =
    person.hunger > BALANCE.hungerYieldThreshold || person.thirst > BALANCE.thirstYieldThreshold;
  return weakened ? age.workYield / 2 : age.workYield;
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
    const lethal = hunger >= BALANCE.hungerHealthThreshold || cold > BALANCE.coldHealthThreshold;
    const wear = lethal
      ? 0
      : ((hunger + cold) / BALANCE.hungerWhenStarving) * BALANCE.healthRecover * dayFraction;
    const heat = Math.max(0, felt - BALANCE.heatStressC) * BALANCE.heatHealthPerDegree * dayFraction;
    const health = clampNeed(person.health - wear - heat);
    return { ...person, hunger, cold, health, alive: health > 0 };
  });
}

export function eatRations(colony: Colony, _days = 1): Colony {
  const stocks = stocksOf(colony);
  let fresh = stocks.fresh;
  let dried = stocks.dried;
  const plan = resolveModifiers(colony).rationPlan;
  const people = colony.people.map((person) => {
    if (!person.alive) return person;
    const need = dailyRationNeed(person, colony);
    const takenFresh = Math.min(fresh, need);
    fresh -= takenFresh;
    const takenDried = Math.min(dried, need - takenFresh);
    dried -= takenDried;
    const fed = takenFresh + takenDried + 1e-9 >= need;
    let hunger = person.hunger;
    if (fed) {
      hunger = Math.max(0, hunger - BALANCE.hungerRecover);
      if (plan) hunger = Math.min(100, hunger + plan.hungerRise);
    }
    return { ...person, hunger };
  });

  return takeStock(takeStock({ ...colony, people }, 'fresh', stocks.fresh - fresh), 'dried', stocks.dried - dried);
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
  return {
    ...colony,
    people: colony.people.map((person) => {
      if (!person.alive) return person;
      let health = person.health;
      if (person.hunger >= BALANCE.hungerHealthThreshold) health -= BALANCE.hungerHealthLoss;
      if (person.thirst >= BALANCE.thirstHealthThreshold) health -= BALANCE.thirstHealthLoss;
      if (person.cold > BALANCE.coldHealthThreshold) health -= BALANCE.coldHealthLoss;
      if (Math.max(person.hunger, person.thirst, person.cold) < BALANCE.recoverNeedCeiling) {
        health += BALANCE.healthRecover;
      }
      health = clampNeed(health);
      return { ...person, health, alive: health > 0 };
    }),
  };
}

export function applyCold(colony: Colony, fireLit: boolean): Colony {
  return withFireLit(colony, fireLit);
}

export const applyNeeds = {
  workYield,
  tickHealth,
};

function clampNeed(value: number): number {
  return Math.max(0, Math.min(100, value));
}

export function totalRations(colony: Colony): number {
  const stocks = stocksOf(colony);
  return stocks.fresh + stocks.dried;
}

export function livingCount(colony: Colony): number {
  return livingPeople(colony).length;
}
