import { BALANCE } from './balance';
import { feltTempC } from './heat';
import type { Colony, Person } from './colony';
import { livingPeople } from './colony';

export function dailyRationNeed(person: Person, colony?: Colony): number {
  if (!person.alive) return 0;
  if (colony?.coldSnap.choice === 'ration' && isRationingDay(colony)) {
    return BALANCE.rationedIntake;
  }
  return person.age === 'child' ? BALANCE.childRation : BALANCE.adultRation;
}

export function workYield(person: Person): number {
  if (!person.alive || person.age === 'child') return 0;
  const base = person.age === 'adult' ? BALANCE.adultYield : BALANCE.adolescentYield;
  return person.hunger > BALANCE.hungerYieldThreshold ? base / 2 : base;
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
  let fresh = colony.stocks.fresh;
  let dried = colony.stocks.dried;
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
      if (colony.coldSnap.choice === 'ration' && isRationingDay(colony)) {
        hunger = Math.min(100, hunger + BALANCE.rationHungerRise);
      }
    }
    return { ...person, hunger };
  });

  return {
    ...colony,
    people,
    stocks: { ...colony.stocks, fresh, dried },
  };
}

export function tickHealth(colony: Colony): Colony {
  return {
    ...colony,
    people: colony.people.map((person) => {
      if (!person.alive) return person;
      let health = person.health;
      if (person.hunger >= BALANCE.hungerHealthThreshold) health -= BALANCE.hungerHealthLoss;
      if (person.cold > BALANCE.coldHealthThreshold) health -= BALANCE.coldHealthLoss;
      if (
        person.hunger < BALANCE.recoverNeedCeiling &&
        person.cold < BALANCE.recoverNeedCeiling
      ) {
        health += BALANCE.healthRecover;
      }
      health = clampNeed(health);
      return { ...person, health, alive: health > 0 };
    }),
  };
}

export function applyCold(colony: Colony, fireLit: boolean): Colony {
  return { ...colony, fireLit };
}

export const applyNeeds = {
  workYield,
  tickHealth,
};

function isRationingDay(colony: Colony): boolean {
  return (
    colony.coldSnap.choice === 'ration' &&
    colony.coldSnap.announced &&
    colony.day < colony.coldSnap.startDay + BALANCE.coldSnapDays
  );
}

function clampNeed(value: number): number {
  return Math.max(0, Math.min(100, value));
}

export function totalRations(colony: Colony): number {
  return colony.stocks.fresh + colony.stocks.dried;
}

export function livingCount(colony: Colony): number {
  return livingPeople(colony).length;
}
