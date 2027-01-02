import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { firstDayOfYear, yearOf } from '../../src/game/clock';
import { createColony, livingPeople, withStandingHuts, withStocks, type Colony, type Person } from '../../src/game/colony';
import type { DomainEvent } from '../../src/game/kernel/events';
import { applyCommand, createGame, stepGame, tickOutcome } from '../../src/game/step';
import { ageAfter } from '../../src/game/model/inhabitants';
import { couplesOf, turnOfYear } from '../../src/game/systems/lineage';
import { deathCause } from '../../src/game/systems/needs';
import { createSettledColony } from '../support/settledCamp';
import { answerDilemma } from '../support/answerDilemma';

const FED = { vegetable: 20, water: 12, wood: 40 };

/** Le premier matin d’une année, dans un camp logé et nourri. */
function springOf(year: number, colony = createColony(3)): Colony {
  return { ...withStocks(withStandingHuts(colony, 4), FED), day: firstDayOfYear(year) };
}

describe('births', () => {
  it('adds a living child with two known parents', () => {
    const events: DomainEvent[] = [];
    const born = turnOfYear(springOf(2), (event) => events.push(event));
    expect(born.people).toHaveLength(3);
    const child = born.people[2]!;
    expect(child).toMatchObject({ age: 'child', alive: true, health: 100, job: null, bornYear: 2 });
    expect(child.parents).toEqual({ mother: 'awa', father: 'tor' });
    expect(['Awa', 'Tor']).not.toContain(child.name);
    expect(events).toContainEqual({ type: 'personBorn', personId: child.id, day: born.day });
  });

  it('needs 15 rations, a free place and a couple', () => {
    const spring = springOf(2);
    const count = (colony: Colony) => turnOfYear(colony).people.length;
    expect(count(withStocks(spring, { ...FED, vegetable: BALANCE.birthRations - 1 }))).toBe(2);
    expect(count({ ...spring, structures: spring.structures.filter((structure) => structure.kind !== 'hut') })).toBe(2);
    expect(count({ ...spring, people: spring.people.map((person) => ({ ...person, alive: person.id === 'awa' })) })).toBe(2);
  });

  it('gives each couple at most one child a spring, and the same children to the same seed', () => {
    const once = turnOfYear(springOf(2));
    expect(once).toEqual(turnOfYear(springOf(2)));
    const twice = turnOfYear({ ...once, day: firstDayOfYear(3) });
    expect(twice.people).toHaveLength(4);
    expect(new Set(twice.people.map((person) => person.id)).size).toBe(4);
    expect(new Set(twice.people.map((person) => person.name)).size).toBe(4);
  });

  it('never makes a couple of siblings, or of a parent and a child', () => {
    const [awa, tor] = createColony(1).people as [Person, Person];
    const grown = (id: string, sex: Person['sex']): Person => ({
      ...awa,
      id,
      sex,
      parents: { mother: 'awa', father: 'tor' },
    });
    const family = { ...createColony(1), people: [awa, { ...tor, alive: false }, grown('a', 'woman'), grown('b', 'man')] };
    expect(couplesOf(family)).toEqual([]);
    const guest: Person = { ...tor, id: 'guest' };
    expect(couplesOf({ ...family, people: [...family.people, guest] }).map(([, man]) => man.id)).toEqual(['guest']);
  });
});

describe('ages of life', () => {
  it('spends 2 years as a child, 1 as an adolescent and 7 as an adult', () => {
    const ages = Array.from({ length: 12 }, (_, years) => ageAfter(years));
    expect(ages).toEqual(['child', 'child', 'adolescent', ...Array(7).fill('adult'), 'elder', 'elder']);
  });

  it('turns a child into an adolescent who can take a job', () => {
    let colony = turnOfYear(springOf(2));
    const { id } = colony.people[2]!;
    colony = turnOfYear({ ...colony, day: firstDayOfYear(3) });
    expect(colony.people[2]!.age).toBe('child');
    const events: DomainEvent[] = [];
    colony = turnOfYear({ ...colony, day: firstDayOfYear(4) }, (event) => events.push(event));
    expect(colony.people[2]!.age).toBe('adolescent');
    expect(events).toContainEqual({ type: 'personGrew', personId: id, age: 'adolescent', day: colony.day });
    for (let times = 0; times < 3; times += 1) colony = applyCommand(colony, { type: 'assign', job: 'wood', delta: 1 });
    expect(colony.people[2]!.job).toBe('wood');
  });

  it('opens the game on two adults in their first adult year', () => {
    const colony = createColony(5);
    expect(colony.people.map((person) => ageAfter(1 - person.bornYear))).toEqual(['adult', 'adult']);
    expect(colony.people.map((person) => ageAfter(1 - person.bornYear - 1))).toEqual(['adolescent', 'adolescent']);
    expect(turnOfYear(springOf(7)).people[0]!.age).toBe('adult');
    expect(turnOfYear(springOf(8)).people[0]!.age).toBe('elder');
  });

  it('lets an elder live 2 to 4 more years, and names old age as the cause', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      let colony = springOf(2, createColony(seed));
      const died = new Map<string, number>();
      for (let year = 2; year <= 13; year += 1) {
        const before = colony;
        colony = turnOfYear({ ...colony, day: firstDayOfYear(year) });
        for (const person of colony.people) {
          if (person.alive || !before.people.find((entry) => entry.id === person.id)?.alive) continue;
          died.set(person.id, year);
          expect(deathCause(person)).toBe('age');
          expect(person.job).toBeNull();
        }
      }
      for (const id of ['awa', 'tor']) {
        expect(died.get(id)).toBeGreaterThanOrEqual(10);
        expect(died.get(id)).toBeLessThanOrEqual(12);
      }
    }
  });

  it('pauses the game when an elder dies, and tells it', () => {
    const start = springOf(12);
    const eve: Colony = { ...start, people: createSettledColony(3).people, day: start.day - 1, hour: 23.9 };
    const { colony, events } = stepGame(eve, 1);
    expect(yearOf(colony.day)).toBe(12);
    expect(events).toContainEqual(expect.objectContaining({ type: 'personDied', personId: 'awa' }));
    expect(colony.paused).toBe(true);
    expect(colony.pauseReason).toBe('death');
  });
});

describe('a colony that lasts', () => {
  it('is lost below two survivors', () => {
    const colony = createSettledColony(3);
    const alone = { ...colony, people: colony.people.map((person, index) => ({ ...person, alive: index < 1 })) };
    expect(tickOutcome(alone).outcome).toBe('lost');
  });

  it('sees a child of the camp work beside its parents', () => {
    let colony = withStandingHuts(createGame(4), 2);
    while (yearOf(colony.day) < 5) {
      if (colony.paused) {
        colony = answerDilemma(colony);
        colony = applyCommand(colony, { type: 'speed', speed: 1 });
      }
      colony = withStocks(colony, FED);
      colony = { ...colony, people: colony.people.map((person) => (person.alive ? { ...person, health: 100, cold: 0 } : person)) };
      colony = stepGame(colony, 0.5).colony;
    }
    expect(livingPeople(colony).filter((person) => person.parents && person.age !== 'child').length).toBeGreaterThan(0);
    expect(livingPeople(colony).length).toBeGreaterThan(3);
  });
});
