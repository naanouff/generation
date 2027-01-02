import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { assignJob, changeAssignment, createColony, createPerson, rotateJobs, type Colony, type Job, type Person } from '../../src/game/colony';
import { isExhausted, restOvernight, tireFromWork } from '../../src/game/systems/fatigue';
import { workYield } from '../../src/game/systems/needs';
import { stepGame } from '../../src/game/step';

/** Le premier jour de l’an 2. */
const YEAR_TWO = BALANCE.lateSummerDays + BALANCE.autumnDays + BALANCE.winterDays + 1;

const adult = (id: string, extra: Partial<Person> = {}): Person => ({
  ...createPerson({ id, name: id, sex: 'woman', age: 'adult', bornYear: -2, parents: null }),
  ...extra,
});
const camp = (people: Person[], extra: Partial<Colony> = {}): Colony => ({ ...createColony(1), day: YEAR_TWO, people, ...extra });
const jobs = (colony: Colony): Array<Job | null> => colony.people.map(({ job }) => job);
const fatigue = (colony: Colony): number[] => colony.people.map((person) => person.fatigue);

describe('fatigue', () => {
  it('rises with the hours worked and falls on a day without a job', () => {
    const colony = camp([adult('a', { job: 'wood', fatigue: 40 }), adult('b', { fatigue: 40 })]);
    expect(fatigue(tireFromWork(colony, 1))).toEqual([40 + BALANCE.fatiguePerWorkDay, 40 - BALANCE.fatigueRestDay]);
    expect(fatigue(tireFromWork(colony, 0.5))).toEqual([40 + BALANCE.fatiguePerWorkDay / 2, 40 - BALANCE.fatigueRestDay / 2]);
  });

  it('leaves the first year as it is', () => {
    const colony = camp([adult('a', { job: 'wood' })], { day: YEAR_TWO - 1 });
    expect(fatigue(tireFromWork(colony, 1))).toEqual([0]);
  });

  it('is partly slept off by a warm and well fed night, and not by a hard one', () => {
    const colony = camp([adult('a', { fatigue: 20 }), adult('b', { fatigue: 20, cold: 40 }), adult('c', { fatigue: 20, hunger: 40 })]);
    expect(fatigue(restOvernight(colony))).toEqual([20 - BALANCE.fatigueGoodNight, 20, 20]);
  });

  it('takes a third of the work past the limit, and nothing more when hunger already halves it', () => {
    const tired = adult('a', { fatigue: BALANCE.fatigueYieldThreshold + 1 });
    expect(isExhausted(tired)).toBe(true);
    expect(workYield(tired)).toBeCloseTo((BALANCE.adultYield * 2) / 3);
    expect(workYield({ ...tired, hunger: 90 })).toBe(BALANCE.adultYield / 2);
    expect(workYield(adult('b', { fatigue: BALANCE.fatigueYieldThreshold }))).toBe(BALANCE.adultYield);
  });

  it('stays between nothing and a hundred', () => {
    const colony = camp([adult('a', { job: 'wood', fatigue: 99 }), adult('b', { fatigue: 3 })]);
    expect(fatigue(tireFromWork(colony, 1))).toEqual([100, 0]);
  });
});

describe('who rests', () => {
  it('lets the most tired rest at dawn, and the rested one takes the post', () => {
    const colony = camp([adult('a', { job: 'wood', fatigue: 30 }), adult('b', { job: 'water', fatigue: 10 }), adult('c')], {
      assignments: { ...createColony(1).assignments, wood: 1, water: 1 },
    });
    expect(jobs(rotateJobs(colony))).toEqual([null, 'water', 'wood']);
  });

  it('moves nobody when everyone has a job', () => {
    const colony = camp([adult('a', { job: 'wood', fatigue: 30 }), adult('b', { job: 'gathering' })], {
      assignments: { ...createColony(1).assignments, wood: 1, gathering: 1 },
    });
    expect(jobs(rotateJobs(colony))).toEqual(['wood', 'gathering']);
  });

  it('never swaps people during the day when the player changes one post', () => {
    const start = camp([adult('a', { job: 'wood', fatigue: 30 }), adult('b', { fatigue: 5 }), adult('c', { fatigue: 20 })], {
      assignments: { ...createColony(1).assignments, wood: 1 },
    });
    const more = changeAssignment(start, 'gathering', 1);
    expect(jobs(more)).toEqual(['wood', 'gathering', null]);
    expect(jobs(changeAssignment(more, 'gathering', -1))).toEqual(['wood', null, null]);
  });

  it('frees the most tired of a job first', () => {
    const two = camp([adult('a', { job: 'wood', fatigue: 5 }), adult('b', { job: 'wood', fatigue: 50 })], {
      assignments: { ...createColony(1).assignments, wood: 2 },
    });
    expect(jobs(assignJob(two, 'wood', 1))).toEqual(['wood', null]);
  });

  it('turns over a whole game: a camp with one person free never gets exhausted', () => {
    let colony = camp([adult('a'), adult('b'), adult('c')]);
    colony = assignJob(assignJob({ ...colony, hour: 0, paused: false, speed: 1 }, 'gathering', 1), 'water', 1);
    const rested = new Set<string>();
    const noon = (day: number): void => {
      while (colony.day < day || colony.hour < 12) colony = { ...stepGame(colony, 2.5).colony, paused: false };
    };
    for (let day = YEAR_TWO; day < YEAR_TWO + 6; day += 1) {
      noon(day);
      for (const person of colony.people) if (!person.job) rested.add(person.id);
      expect(Math.max(...fatigue(colony))).toBeLessThan(BALANCE.fatigueYieldThreshold);
    }
    expect([...rested].sort()).toEqual(['a', 'b', 'c']);
  });
});
