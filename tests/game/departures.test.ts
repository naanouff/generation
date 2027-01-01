import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { firstDayOfYear } from '../../src/game/clock';
import { createColony, createPerson, livingPeople, withStocks, type Colony, type Person } from '../../src/game/colony';
import type { DomainEvent } from '../../src/game/kernel/events';
import { stepGame } from '../../src/game/kernel/runner';
import { daysBeforeLeaving, stepDepartures } from '../../src/game/systems/departures';
import { milestoneOf } from '../../src/game/systems/milestone';
import { deathCause } from '../../src/game/systems/needs';

const { hardLifeHealth, hardLifeDays, leavingNoticeDays } = BALANCE;
const WARNED = hardLifeDays;
const LAST_NIGHT = hardLifeDays + leavingNoticeDays - 1;

const person = (id: string, extra: Partial<Person> = {}): Person => ({
  ...createPerson({ id, name: id, sex: 'woman', age: 'adult', bornYear: -2, parents: null }),
  arrivedOn: 30,
  ...extra,
});
/** Il a faim : sa santé ne remonte pas. */
const weary = (id: string, extra: Partial<Person> = {}): Person => person(id, { health: hardLifeHealth - 1, hunger: 60, ...extra });
const camp = (...others: Person[]): Colony => {
  const colony = createColony(1);
  return { ...colony, day: 60, people: [...colony.people, ...others] };
};
const nights = (colony: Colony, count: number): { colony: Colony; told: Array<[number, string]> } => {
  const told: Array<[number, string]> = [];
  let next = colony;
  for (let night = 1; night <= count; night += 1) {
    next = stepDepartures(next, (event) => told.push([night, event.type]));
  }
  return { colony: next, told };
};
const find = (colony: Colony, id: string): Person => colony.people.find((entry) => entry.id === id)!;

describe('departures', () => {
  it('warns after six hard days, then lets someone go three days later', () => {
    const { colony, told } = nights({ ...camp(weary('bran')) }, 12);
    expect(told).toEqual([
      [6, 'personThinksOfLeaving'],
      [9, 'personLeft'],
    ]);
    expect(find(colony, 'bran')).toMatchObject({ alive: false, leftOn: 60, diedOn: null, job: null });
    expect(livingPeople(colony)).toHaveLength(2);
  });

  it('counts down for the player, and only once warned', () => {
    expect(daysBeforeLeaving(weary('bran', { hardDays: WARNED - 1 }))).toBeNull();
    expect(daysBeforeLeaving(weary('bran', { hardDays: WARNED }))).toBe(3);
    expect(daysBeforeLeaving(weary('bran', { hardDays: LAST_NIGHT }))).toBe(1);
  });

  it('keeps whoever gets better in time, and starts again from zero', () => {
    const better = camp(weary('bran', { hardDays: LAST_NIGHT, health: hardLifeHealth }));
    const { colony, told } = nights(better, 1);
    expect(told).toEqual([[1, 'personStays']]);
    expect(find(colony, 'bran')).toMatchObject({ alive: true, hardDays: 0 });
    expect(nights(camp(weary('bran', { hardDays: 2, health: hardLifeHealth })), 1).told).toEqual([]);
  });

  it('never lets Awa nor Tor go', () => {
    const colony = camp(person('bran'));
    const poor = { ...colony, people: colony.people.map((entry) => (entry.id === 'bran' ? entry : { ...entry, health: 5, hunger: 60 })) };
    expect(nights(poor, 20).told).toEqual([]);
  });

  it('never lets the parent of a child go, until the child has grown', () => {
    const child = person('runa', { age: 'child', parents: { mother: 'bran', father: 'tor' } });
    expect(nights(camp(weary('bran'), child), 20).told).toEqual([]);
    expect(nights(camp(weary('bran'), { ...child, age: 'adolescent' }), 6).told).toEqual([[6, 'personThinksOfLeaving']]);
    expect(nights(camp(weary('bran'), { ...child, alive: false }), 6).told).toEqual([[6, 'personThinksOfLeaving']]);
  });

  it('only concerns adults', () => {
    expect(nights(camp(weary('a', { age: 'child' }), weary('b', { age: 'adolescent' }), weary('c', { age: 'elder' })), 20).told).toEqual([]);
  });

  it('never ends the game: nobody goes when only one would stay', () => {
    const two = camp(weary('bran', { hardDays: LAST_NIGHT }), weary('mila', { hardDays: LAST_NIGHT }));
    const withoutTor = { ...two, people: two.people.filter(({ id }) => id !== 'tor') };
    const { colony, told } = nights(withoutTor, 20);
    expect(told.filter(([, type]) => type === 'personLeft')).toHaveLength(1);
    expect(livingPeople(colony)).toHaveLength(BALANCE.failSurvivors);
  });

  it('waits as long as health goes up, without forgetting the hard days', () => {
    const fed = camp(weary('bran', { hardDays: LAST_NIGHT, hunger: 0 }));
    const { colony, told } = nights(fed, 10);
    expect(told).toEqual([]);
    expect(find(colony, 'bran').hardDays).toBe(LAST_NIGHT);
  });

  it('goes on counting when a single food keeps health from going up', () => {
    const meals = Array.from({ length: BALANCE.dietWindowDays }, () => ['fish' as const]);
    const fed = { ...camp(weary('bran', { hardDays: LAST_NIGHT, hunger: 0 })), meals };
    expect(nights(fed, 1).told).toEqual([[1, 'personLeft']]);
  });

  it('waits for the sick to recover before counting on', () => {
    const illness = { kind: 'fever' as const, daysLeft: 3, care: 0, post: null };
    const { colony, told } = nights(camp(weary('bran', { hardDays: LAST_NIGHT, illness })), 5);
    expect(told).toEqual([]);
    expect(find(colony, 'bran').hardDays).toBe(LAST_NIGHT);
  });

  it('is not a death: no pause, no cause, and the outfit goes along', () => {
    const outfit = { material: 'hide' as const, wornDays: 1 };
    const before: Colony = {
      ...withStocks(camp(weary('bran', { hardDays: LAST_NIGHT, job: 'wood', outfit, health: 20, cold: 90, recoveredOn: 59 })), { vegetable: 30, water: 30, wood: 30 }),
      hour: 23.99,
      paused: false,
      speed: 1,
    };
    const events: DomainEvent[] = [];
    let colony = { ...before, assignments: { ...before.assignments, wood: 1 } };
    while (colony.day === before.day) {
      const step = stepGame(colony, 0.5);
      colony = step.colony;
      events.push(...step.events);
    }
    expect(events.map(({ type }) => type)).toContain('personLeft');
    expect(events.map(({ type }) => type)).not.toContain('personDied');
    expect(events.map(({ type }) => type)).not.toContain('outfitReturned');
    expect(colony.pauseReason).not.toBe('death');
    expect(deathCause(find(colony, 'bran'))).toBeNull();
    expect(livingPeople(colony).filter(({ job }) => job === 'wood')).toHaveLength(colony.assignments.wood);
  });

  it('takes whoever left out of the count of the era, from that day', () => {
    const since = firstDayOfYear(3);
    const four = { ...camp(person('bran', { arrivedOn: since }), person('mila', { arrivedOn: since })), day: since + 10, hour: 0 };
    expect(milestoneOf(four)).toMatchObject({ people: 4, heldDays: 10 });
    const left = { ...four, people: four.people.map((entry) => (entry.id === 'bran' ? { ...entry, alive: false, leftOn: since + 9 } : entry)) };
    expect(milestoneOf(left)).toMatchObject({ people: 3, heldDays: 0 });
    expect(milestoneOf({ ...left, day: since + 40, people: left.people.map((entry) => (entry.id === 'bran' ? { ...entry, leftOn: since + 30 } : entry)) }).reachedOn).toBe(since + 24);
  });
});
