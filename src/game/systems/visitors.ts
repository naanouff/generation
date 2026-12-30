import { BALANCE } from '../balance';
import { seasonStart, yearOf } from '../clock';
import { createPerson, livingPeople, type Colony, type Person, type Sex } from '../colony';
import type { EventSink } from '../kernel/events';
import { resolveModifiers } from '../kernel/modifiers';
import { rollFor } from '../rng';
import { freeName } from './lineage';
import { takeRations, totalRations } from './needs';

/** Le jour où des gens passent cette année, ou 0 la première année. */
export function visitDay(colony: Colony): number {
  const year = yearOf(colony.day);
  if (year < BALANCE.visitorsFirstYear) return 0;
  const { visitFirstOffset: first, visitLastOffset: last } = BALANCE;
  return seasonStart(year, 'lateSummer')! + first + Math.floor(rollFor(colony.seed, `visit:${year}`) * (last - first + 1));
}

export function freePlaces(colony: Colony): number {
  return Math.max(0, resolveModifiers(colony).housingPlaces - livingPeople(colony).length);
}

/** Combien de personnes de plus le camp peut loger et nourrir. */
export function roomForVisitors(colony: Colony): number {
  return Math.min(freePlaces(colony), Math.floor(totalRations(colony) / BALANCE.visitorRations));
}

/** Ceux qui demandent à rester cette année : une personne, ou deux si le camp peut les prendre. */
export function visitorsOf(colony: Colony): Person[] {
  const year = yearOf(colony.day);
  const pair = roomForVisitors(colony) >= 2 && rollFor(colony.seed, `visit:${year}:pair`) < BALANCE.visitorPairChance;
  const sexes: Sex[] = pair ? ['woman', 'man'] : [awaitedSex(colony)];
  const visitors: Person[] = [];
  for (const [index, sex] of sexes.entries()) {
    const id = visitorId(year, index);
    const yearsAdult = Math.floor(rollFor(colony.seed, `${id}:age`) * BALANCE.visitorAdultYearsMax);
    visitors.push({
      ...createPerson({
        id,
        name: freeName({ ...colony, people: [...colony.people, ...visitors] }, id, sex),
        sex,
        age: 'adult',
        bornYear: year - BALANCE.childYears - BALANCE.adolescentYears - yearsAdult,
        parents: null,
      }),
      arrivedOn: colony.day,
    });
  }
  return visitors;
}

/** Le camp a de quoi offrir un repas à ceux qui repartent. */
export function canShareMeal(colony: Colony): boolean {
  return totalRations(colony) >= BALANCE.sharedMealRations;
}

/** Ceux que le joueur vient d’accueillir entrent au camp, une seule fois. Ils laissent un sac de graines, comme ceux qui partagent un repas. */
export function settleVisitors(colony: Colony, emit: EventSink['emit'] = () => undefined): Colony {
  const choice = colony.events.visitors?.choice;
  if (choice === 'share' && colony.seedsOn === null) return withSeeds(takeRations(colony, BALANCE.sharedMealRations), emit);
  if (choice !== 'welcome') return colony;
  if (colony.people.some(({ id }) => id === visitorId(yearOf(colony.day), 0))) return colony;
  const visitors = visitorsOf(colony);
  for (const { id } of visitors) emit({ type: 'personArrived', personId: id, day: colony.day });
  return withSeeds({ ...colony, people: [...colony.people, ...visitors] }, emit);
}

/** Un seul sac suffit : le premier reste. */
function withSeeds(colony: Colony, emit: EventSink['emit']): Colony {
  if (colony.seedsOn !== null) return colony;
  emit({ type: 'seedsReceived', day: colony.day });
  return { ...colony, seedsOn: colony.day };
}

function visitorId(year: number, index: number): string {
  return `visitor:${year}:${index}`;
}

/** Une personne seule est de celles qui manquent au camp pour former un couple. */
function awaitedSex(colony: Colony): Sex {
  const count = (sex: Sex): number => livingPeople(colony).filter((person) => person.sex === sex && person.age !== 'elder').length;
  const [women, men] = [count('woman'), count('man')];
  if (women !== men) return women > men ? 'man' : 'woman';
  return rollFor(colony.seed, `visit:${yearOf(colony.day)}:sex`) < 0.5 ? 'woman' : 'man';
}
