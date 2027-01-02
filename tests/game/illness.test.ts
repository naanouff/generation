import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { assignJob, createColony, createPerson, emptyAssignments, type Colony, type Person } from '../../src/game/colony';
import type { DomainEvent } from '../../src/game/kernel/events';
import { resolveModifiers } from '../../src/game/kernel/modifiers';
import { careFromWork, fallIll, illnessRisks, keepPosts, runIllness } from '../../src/game/systems/illness';
import { deathCause, tickHealth, workYield } from '../../src/game/systems/needs';

/** Le premier jour de l’an 2. */
const YEAR_TWO = BALANCE.lateSummerDays + BALANCE.autumnDays + BALANCE.winterDays + 1;

const adult = (id: string, extra: Partial<Person> = {}): Person => ({
  ...createPerson({ id, name: id, sex: 'woman', age: 'adult', bornYear: -2, parents: null }),
  ...extra,
});
const sick = (id: string, extra: Partial<Person> = {}): Person =>
  adult(id, { illness: { kind: 'fever', daysLeft: BALANCE.illnessDays, care: 0, post: null }, ...extra });
const camp = (people: Person[], extra: Partial<Colony> = {}): Colony => ({ ...createColony(1), day: YEAR_TWO, people, ...extra });
const night = (colony: Colony): Colony => runIllness(tickHealth(colony));
const nightsUntilWell = (colony: Colony, cared: boolean): { nights: number; health: number } => {
  let next = colony;
  let nights = 0;
  while (next.people[0]!.illness && nights < 30) {
    next = night(cared ? careFromWork(next, 1) : next);
    nights += 1;
  }
  return { nights, health: next.people[0]!.health };
};

describe('illness', () => {
  it('lasts four days and takes four health a day', () => {
    const { nights, health } = nightsUntilWell(camp([sick('a')]), false);
    expect(nights).toBe(4);
    // Ce que la nuit rend ne compense que la faim ordinaire de la journée.
    expect(health).toBeLessThanOrEqual(100 - 3 * (BALANCE.illnessHealthLoss - BALANCE.healthRecoverSingle));
    expect(night(camp([sick('a', { health: 50 })])).people[0]!.health).toBe(50 + BALANCE.healthRecoverSingle - BALANCE.illnessHealthLoss);
  });

  it('lasts half as long and takes half as much with someone to care', () => {
    const colony = camp([sick('a', { health: 50 }), adult('b', { job: 'care' })]);
    expect(nightsUntilWell(colony, true).nights).toBe(2);
    expect(night(careFromWork(colony, 1)).people[0]!.health).toBe(50 + BALANCE.healthRecoverSingle - BALANCE.illnessHealthLoss / 2);
  });

  it('counts the hours of care, not the job held at midnight', () => {
    const colony = camp([sick('a', { health: 50 }), adult('b', { job: 'care' })]);
    expect(careFromWork(colony, 0.5).people[0]!.illness!.care).toBe(0.5);
  });

  it('lets one person care for three, the weakest first', () => {
    const colony = camp([sick('a', { health: 90 }), sick('b', { health: 20 }), sick('c', { health: 50 }), sick('d', { health: 40 }), adult('e', { job: 'care' })]);
    expect(careFromWork(colony, 1).people.map(({ illness }) => illness?.care)).toEqual([0, 1, 1, 1, undefined]);
  });

  it('keeps a sick person from working, and gives the post to someone free', () => {
    expect(workYield(sick('a'))).toBe(0);
    const colony = assignJob(camp([sick('a'), adult('b')]), 'wood', 2);
    expect(colony.people.map(({ job }) => job)).toEqual([null, 'wood']);
    expect(colony.assignments.wood).toBe(1);
  });

  it('gives the post back once well, when nobody could take it', () => {
    const before = assignJob(assignJob(camp([adult('a'), adult('b')]), 'wood', 1), 'water', 1);
    const worker = before.people.find(({ job }) => job === 'wood')!;
    const ill: Colony = {
      ...before,
      people: before.people.map((person) => (person === worker ? { ...person, job: null, illness: sick('x').illness } : person)),
      assignments: { ...emptyAssignments(), water: 1 },
    };
    let colony = keepPosts(before, ill);
    expect(colony.people.find(({ id }) => id === worker.id)!.illness!.post).toBe('wood');
    for (let day = 0; day < BALANCE.illnessDays; day += 1) colony = night(colony);
    expect(colony.assignments).toMatchObject({ wood: 1, water: 1 });
  });

  it('comes from cold, tiredness, spoiled food or a single food', () => {
    const kinds = (person: Person, spoiled = 0, extra: Partial<Colony> = {}): string[] =>
      illnessRisks(camp([person], extra), person, spoiled).filter(({ chance }) => chance > 0).map(({ kind }) => kind);
    expect(kinds(adult('a'))).toEqual([]);
    expect(kinds(adult('a', { cold: BALANCE.feverColdLevel }))).toEqual(['fever']);
    expect(kinds(adult('a', { fatigue: BALANCE.fatigueYieldThreshold + 1 }))).toEqual(['fever']);
    expect(kinds(adult('a'), BALANCE.stomachSpoiledRations)).toEqual(['stomach']);
    expect(kinds(adult('a'), 0, { meals: Array.from({ length: BALANCE.dietWindowDays }, () => ['dried' as const]) })).toEqual(['languor']);
  });

  it('spares the first year, the sick, and who has just recovered', () => {
    const cold = { cold: 100, fatigue: 100 };
    const risks = (person: Person, day = YEAR_TWO): number => illnessRisks(camp([person], { day }), person, 99).length;
    expect(risks(adult('a', cold), YEAR_TWO - 1)).toBe(0);
    expect(risks(sick('a', cold))).toBe(0);
    expect(risks(adult('a', { ...cold, recoveredOn: YEAR_TWO - 1 }))).toBe(0);
    expect(risks(adult('a', { ...cold, recoveredOn: YEAR_TWO - BALANCE.illnessRespiteDays }))).toBeGreaterThan(0);
  });

  it('falls the same way each time for one seed, and tells it', () => {
    const colony = camp(Array.from({ length: 60 }, (_, index) => adult(`p${index}`, { cold: 100, fatigue: 100 })));
    const events: DomainEvent[] = [];
    const first = fallIll(colony, 0, (event) => events.push(event));
    const ill = first.people.filter(({ illness }) => illness).map(({ id }) => id);
    expect(ill.length).toBeGreaterThan(0);
    expect(ill.length).toBeLessThan(60);
    expect(events.map((event) => (event.type === 'personFellIll' ? event.personId : ''))).toEqual(ill);
    expect(fallIll(colony, 0, () => undefined)).toEqual(first);
  });

  it('names the illness as the cause of a death', () => {
    const person = night(camp([sick('a', { health: 1 })])).people[0]!;
    expect(person.alive).toBe(false);
    expect(deathCause(person)).toBe('fever');
  });

  it('opens the care job with the first sick person, and leaves it open', () => {
    const opens = (person: Person): boolean => resolveModifiers(camp([person])).unlockedJobs.has('care');
    expect(opens(adult('a'))).toBe(false);
    expect(opens(sick('a'))).toBe(true);
    expect(opens(adult('a', { recoveredOn: 30 }))).toBe(true);
  });
});
