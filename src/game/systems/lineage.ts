import { BALANCE, CAMP_NAMES, STARTING_PEOPLE } from '../balance';
import { yearOf } from '../clock';
import { createPerson, livingPeople, syncJobs, type Colony, type Person, type Sex } from '../colony';
import type { BirthLack, EventSink } from '../kernel/events';
import { resolveModifiers } from '../kernel/modifiers';
import { AGE_CLASS_DEFS, ageAfter, ELDER_FROM_YEARS } from '../model/inhabitants';
import { rollFor } from '../rng';
import { totalRations } from './needs';

/** Au printemps, chacun prend une année, les plus vieux s’éteignent, puis les enfants naissent. */
export function turnOfYear(colony: Colony, emit: EventSink['emit'] = () => undefined): Colony {
  const year = yearOf(colony.day);
  const people = colony.people.map((person) => {
    if (!person.alive) return person;
    const years = year - person.bornYear;
    if (years >= ELDER_FROM_YEARS + elderYears(colony.seed, person.id)) return { ...person, alive: false, diedOn: colony.day };
    const age = ageAfter(years);
    if (age === person.age) return person;
    emit({ type: 'personGrew', personId: person.id, age, day: colony.day });
    return { ...person, age };
  });
  return welcomeChildren(syncJobs({ ...colony, people }), emit);
}

/** Un couple réunit une femme et un homme adultes, jamais de la même famille proche. */
export function couplesOf(colony: Colony): Array<[Person, Person]> {
  const adults = livingPeople(colony).filter((person) => AGE_CLASS_DEFS[person.age].reproducesInSpring);
  const taken = new Set<string>();
  return adults
    .filter((person) => person.sex === 'woman')
    .flatMap((woman): Array<[Person, Person]> => {
      const man = adults.find((other) => other.sex === 'man' && !taken.has(other.id) && !closeKin(woman, other));
      if (!man) return [];
      taken.add(man.id);
      return [[woman, man]];
    });
}

export function childrenOf(people: readonly Person[], parent: Person): Person[] {
  return people.filter((person) => isParentOf(parent, person));
}

/** Les premiers habitants dont cette personne descend, dans leur ordre d’arrivée. */
export function foundersBehind(people: readonly Person[], person: Person): Person[] {
  const seen = new Set<Person>();
  const climb = (child: Person): void => {
    for (const parent of people) {
      if (seen.has(parent) || !isParentOf(parent, child)) continue;
      seen.add(parent);
      climb(parent);
    }
  };
  climb(person);
  return people.filter((other) => seen.has(other) && STARTING_PEOPLE.some(({ id }) => id === other.id));
}

function welcomeChildren(colony: Colony, emit: EventSink['emit']): Colony {
  let next = colony;
  const couples = couplesOf(colony);
  const missed = (parents: readonly string[], lack: BirthLack): void =>
    emit({ type: 'birthMissed', parents, lack, rations: totalRations(next), day: next.day });
  if (couples.length === 0) missed([], 'couple');
  for (const [mother, father] of couples) {
    const roomLeft = resolveModifiers(next).housingPlaces > livingPeople(next).length;
    if (!roomLeft || totalRations(next) < BALANCE.birthRations) {
      missed([mother.id, father.id], roomLeft ? 'food' : 'place');
      continue;
    }
    const id = `born:${next.people.length}`;
    const sex: Sex = rollFor(next.seed, `${id}:sex`) < 0.5 ? 'woman' : 'man';
    const child = createPerson({
      id,
      name: freeName(next, id, sex),
      sex,
      age: 'child',
      bornYear: yearOf(next.day),
      parents: { mother: mother.id, father: father.id },
    });
    next = { ...next, people: [...next.people, child] };
    emit({ type: 'personBorn', personId: id, day: next.day });
  }
  return next;
}

/** Quand tous les prénoms ont servi, un enfant porte celui d’un mort. */
export function freeName(colony: Colony, id: string, sex: Sex): string {
  const names: readonly string[] = CAMP_NAMES[sex];
  const without = (people: readonly Person[]): string[] =>
    names.filter((name) => !people.some((person) => person.name === name));
  const choice = [without(colony.people), without(livingPeople(colony)), names].find((list) => list.length > 0)!;
  return choice[Math.floor(rollFor(colony.seed, `${id}:name`) * choice.length)]!;
}

function closeKin(one: Person, other: Person): boolean {
  const siblings =
    one.parents !== null &&
    other.parents !== null &&
    (one.parents.mother === other.parents.mother || one.parents.father === other.parents.father);
  return siblings || isParentOf(one, other) || isParentOf(other, one);
}

function isParentOf(parent: Person, child: Person): boolean {
  return child.parents !== null && (child.parents.mother === parent.id || child.parents.father === parent.id);
}

function elderYears(seed: number, id: string): number {
  const { elderYearsMin: min, elderYearsMax: max } = BALANCE;
  return min + Math.floor(rollFor(seed, `${id}:elder`) * (max - min + 1));
}
