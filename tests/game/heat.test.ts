import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { feltTempC, fireWarmthC, hutIndexOf } from '../../src/game/heat';
import { outdoorTempC } from '../../src/game/climate';
import { assignJob } from '../../src/game/colony';
import { createGame } from '../../src/game/step';

describe('heat bonuses', () => {
  it('adds no clothing warmth while the inhabitants wear only a slip', () => {
    const colony = createGame(5);
    expect(colony.people.every((person) => person.clothingWarmthC === 0)).toBe(true);
  });

  it('warms a hut by 10 degrees above outdoor temperature', () => {
    expect(BALANCE.hutWarmthC).toBe(10);
  });

  it('warms 20 degrees at the campfire and 4 degrees at 20 metres, then nothing beyond', () => {
    expect(fireWarmthC(0, true)).toBe(20);
    expect(fireWarmthC(20, true)).toBe(4);
    expect(fireWarmthC(10, true)).toBe(12);
    expect(fireWarmthC(21, true)).toBe(0);
    expect(fireWarmthC(0, false)).toBe(0);
  });

  it('makes a housed person at the night fire warmer than a gatherer at the post', () => {
    let colony = createGame(5);
    colony = assignJob(colony, 'gathering', 1);
    const worker = colony.people.find((person) => person.job === 'gathering')!;
    const idle = colony.people.find((person) => person.job === null && person.age !== 'child')!;

    const dayWorker = feltTempC({ ...colony, day: 6, hour: 12 }, worker);
    const nightIdle = feltTempC({ ...colony, day: 6, hour: 22 }, idle);
    const outdoorNight = outdoorTempC({ ...colony, day: 6, hour: 22 });

    expect(nightIdle).toBeGreaterThan(dayWorker);
    expect(nightIdle).toBeGreaterThan(outdoorNight + BALANCE.hutWarmthC);
  });

  it('gives no campfire warmth on a late-summer work day', () => {
    const colony = createGame(5);
    const idle = colony.people[0]!;
    const day = feltTempC({ ...colony, day: 2, hour: 14 }, idle);
    const outdoor = outdoorTempC({ ...colony, day: 2, hour: 14 });

    expect(day).toBe(outdoor);
  });

  it('still warms by the campfire on a late-summer night', () => {
    const colony = { ...createGame(5), hutCount: 0 };
    const idle = colony.people[0]!;
    const night = feltTempC({ ...colony, day: 2, hour: 22 }, idle);
    const outdoor = outdoorTempC({ ...colony, day: 2, hour: 22 });

    expect(night).toBeGreaterThan(outdoor);
  });

  it('keeps a housed late-summer night at or below 37 degrees', () => {
    const colony = createGame(5);
    const idle = colony.people[0]!;
    const night = feltTempC({ ...colony, day: 2, hour: 22 }, idle);

    expect(night).toBeLessThanOrEqual(BALANCE.heatStressC);
  });

  it('assigns the first living inhabitants to the standing huts, three places each', () => {
    const colony = createGame(5);
    expect(hutIndexOf(colony, colony.people[0]!)).toBe(0);
    expect(hutIndexOf(colony, colony.people[2]!)).toBe(0);
    expect(hutIndexOf(colony, colony.people[3]!)).toBe(1);
    expect(hutIndexOf(colony, colony.people[5]!)).toBe(1);
  });

  it('leaves an inhabitant without a hut when every place is taken', () => {
    const colony = createGame(5);
    const crowded = {
      ...colony,
      hutCount: 1,
      people: [
        ...colony.people,
        { ...colony.people[0]!, id: 'extra', name: 'Extra' },
      ],
    };
    expect(hutIndexOf(crowded, crowded.people[2]!)).toBe(0);
    expect(hutIndexOf(crowded, crowded.people[3]!)).toBeNull();
    expect(hutIndexOf(crowded, crowded.people[6]!)).toBeNull();
  });
});
