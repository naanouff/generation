import { BALANCE } from '../balance';
import { seasonForDay } from '../clock';
import { addStock, storageSpaceOf, type Colony } from '../colony';
import type { DomainEvent } from '../kernel/events';
import { resolveModifiers } from '../kernel/modifiers';
import { ANIMAL_DEFS, type AnimalDef, type AnimalInstance } from '../model/animals';
import { nextRng } from '../rng';
import { countCraft } from './knowledge';
import { workYield } from './needs';
import { countInValley } from './valleyTally';
import { animalStop } from './wildlife';

/** La piste suivie par tous les chasseurs : avancement de 0 à 1 vers le tir. */
export type Hunt = { readonly animalId: string; readonly progress: number };

/** La bête suivie, sinon la plus proche du camp parmi celles qui ont le moins fui. */
export function selectPrey(colony: Colony): AnimalInstance | null {
  const present = colony.animals.filter((animal) => animal.downed === null);
  const tracked = present.find((animal) => animal.id === colony.hunt?.animalId);
  if (tracked) return tracked;
  return (
    [...present].sort(
      (left, right) =>
        left.escapes - right.escapes ||
        Math.hypot(left.home.x, left.home.z) - Math.hypot(right.home.x, right.home.z)
    )[0] ?? null
  );
}

export function stepHunting(
  colony: Colony,
  workDayFraction: number,
  emit: (event: DomainEvent) => void = () => undefined
): Colony {
  if (workDayFraction <= 0 || colony.outcome !== 'playing') return colony;
  if (resolveModifiers(colony).blockedJobs.has('hunting')) return colony;
  let effort = workDayFraction * hunterYield(colony);
  let next = colony;
  while (effort > 1e-9 && storageSpaceOf(next, 'meat') > 1e-9) {
    const prey = selectPrey(next);
    if (!prey) break;
    const def = ANIMAL_DEFS[prey.kind];
    const needed = trackDaysOf(def, next.day);
    const done = next.hunt?.animalId === prey.id ? next.hunt.progress : 0;
    const spent = Math.min(effort, (1 - done) * needed);
    effort -= spent;
    if (def.atBank) next = countCraft(next, 'bankDays', spent);
    const progress = done + spent / needed;
    next = progress < 1 - 1e-9 ? { ...next, hunt: { animalId: prey.id, progress } } : shoot(next, prey, emit);
  }
  return next;
}

/** Une autre bête reprend la place laissée, et les fuites s’oublient. */
export function returnAnimals(colony: Colony): Colony {
  let returned = 0;
  const animals = colony.animals.map((animal) => {
    if (animal.downed && colony.day - animal.downed.day >= ANIMAL_DEFS[animal.kind].returnDays) {
      returned += 1;
      return { ...animal, downed: null, escapes: 0 };
    }
    return animal;
  });
  return countInValley({ ...colony, animals }, 'gameReturned', returned);
}

/** Viande attendue pour une journée d’un chasseur valide, sur la bête suivie. */
export function expectedMeatPerDay(colony: Colony): number {
  const prey = selectPrey(colony);
  if (!prey) return 0;
  const def = ANIMAL_DEFS[prey.kind];
  return (def.meat * def.hitChance) / trackDaysOf(def, colony.day);
}

function shoot(colony: Colony, prey: AnimalInstance, emit: (event: DomainEvent) => void): Colony {
  const def = ANIMAL_DEFS[prey.kind];
  const rolled = nextRng(colony.rng);
  const hit = rolled.value < def.hitChance;
  const { day, hour } = colony;
  const at = animalStop(colony, prey);
  const animals = colony.animals.map((animal) => {
    if (animal.id !== prey.id) return animal;
    return hit ? { ...animal, downed: { ...at, day, hour } } : { ...animal, escapes: animal.escapes + 1 };
  });
  emit({ type: 'huntEnded', animal: prey.kind, hit, meat: hit ? def.meat : 0, day, hour });
  const next = { ...colony, rng: rolled.rng, hunt: null, animals };
  if (!hit) return next;
  const stocked = addStock(addStock(next, 'meat', def.meat), 'hide', def.hides);
  return countCraft(countCraft(countInValley(stocked, 'gameKilled'), 'hides', def.hides), 'bones', def.bones);
}

function trackDaysOf(def: AnimalDef, day: number): number {
  return def.trackDays * (seasonForDay(day) === 'winter' ? BALANCE.huntWinterFactor : 1);
}

function hunterYield(colony: Colony): number {
  return colony.people
    .filter((person) => person.job === 'hunting')
    .reduce((sum, person) => sum + workYield(person), 0);
}
