import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { assignJob, createColony, stocksOf, withStocks, type Colony } from '../../src/game/colony';
import { resolveModifiers } from '../../src/game/kernel/modifiers';
import { countCraft, openKnowledge, knows } from '../../src/game/systems/knowledge';
import { stepHarvesting } from '../../src/game/systems/harvesting';
import { stepHunting } from '../../src/game/systems/hunting';
import { carryRiverWater, estimateJobDailyGain, runWorkshops } from '../../src/game/systems/production';
import { VALLEY } from '../../src/game/model/valley';

const withStanding = (colony: Colony, kind: string): Colony => ({
  ...colony,
  structures: [...colony.structures, { id: `${kind}:0`, kind, position: { x: 6, z: 6 }, yaw: 0, state: 'standing' }],
});
const knowing = (colony: Colony): Colony => ({ ...colony, knowledge: { ...colony.knowledge, opened: { fishing: 1 } } });
const onDay = (day: number): Colony => ({ ...assignJob(knowing(createColony(1)), 'fishing', 1), day });
const fishIn = (colony: Colony): number => stocksOf(colony).fish;

const SUMMER = 1;
const AUTUMN = 8;
const WINTER = 18;
const SPRING = 27;

describe('fishing', () => {
  it('opens after enough bones and days at the river bank, and gives the job', () => {
    const boned = openKnowledge(countCraft(createColony(1), 'bones', BALANCE.fishingBones));
    expect(knows(boned, 'fishing')).toBe(false);
    expect(resolveModifiers(boned).unlockedJobs.has('fishing')).toBe(false);
    const open = openKnowledge(countCraft(boned, 'bankDays', BALANCE.fishingBankDays));
    expect(knows(open, 'fishing')).toBe(true);
    expect(resolveModifiers(open).unlockedJobs.has('fishing')).toBe(true);
  });

  it('counts a day at the bank for whoever carries river water, not for whoever draws from a well', () => {
    const carrying = assignJob(createColony(1), 'water', 2);
    expect(carryRiverWater(carrying).knowledge.work.bankDays).toBe(2);
    expect(carryRiverWater(withStanding(carrying, 'well')).knowledge.work.bankDays).toBe(0);
  });

  it('can still open for a camp that built its well: duck hunting is spent at the bank', () => {
    let colony = assignJob(withStanding(createColony(5), 'well'), 'hunting', 2);
    for (let day = 0; day < 40 && !knows(colony, 'fishing'); day += 1) {
      colony = openKnowledge(stepHunting(withStocks(colony, { meat: 0 }), 1));
      colony = { ...colony, animals: colony.animals.map((animal) => ({ ...animal, downed: null })) };
    }
    expect(knows(colony, 'fishing')).toBe(true);
  });

  it('keeps no bone from a duck, and no bank day from a hare', () => {
    const only = (kind: string): Colony => {
      const colony = assignJob(createColony(5), 'hunting', 2);
      return stepHunting({ ...colony, animals: colony.animals.filter((animal) => animal.kind === kind) }, 1);
    };
    expect(only('duck').knowledge.work.bones).toBe(0);
    expect(only('duck').knowledge.work.bankDays).toBeGreaterThan(0);
    expect(only('rabbit').knowledge.work.bankDays).toBe(0);
    expect(only('rabbit').knowledge.work.bones).toBeGreaterThan(0);
  });

  it('yields with the season, least under the ice, as the jobs panel says', () => {
    const catches = [SPRING, SUMMER, AUTUMN, WINTER].map((day) => {
      const colony = onDay(day);
      const caught = fishIn(stepHarvesting(colony, 1));
      expect(estimateJobDailyGain(colony, 'fishing')).toBeCloseTo(caught);
      return caught;
    });
    expect(catches).toEqual([BALANCE.fishSpring, BALANCE.fishSummer, BALANCE.fishAutumn, BALANCE.fishWinter]);
    expect(Math.min(...catches)).toBe(BALANCE.fishWinter);
  });

  it('stops when the pantry is full', () => {
    const full = withStocks(onDay(SUMMER), { vegetable: BALANCE.foodCacheCapacity });
    expect(fishIn(stepHarvesting(full, 1))).toBeCloseTo(0);
  });

  it('dries like meat, and first: nothing spoils faster', () => {
    const drying = assignJob(withStanding(createColony(1), 'dryer'), 'drying', 1);
    const dried = stocksOf(runWorkshops(withStocks(drying, { fish: 2, meat: 5, vegetable: 0, dried: 0 })));
    expect(dried.fish).toBeCloseTo(0);
    expect(dried.meat).toBeLessThan(5);
    expect(dried.dried).toBeCloseTo(BALANCE.dryerBatch / BALANCE.driedRation);
  });

  it('sends people to the camp side of the river', () => {
    const { x, z } = VALLEY.camp.posts.fishing;
    const river = VALLEY.river.course.reduce((near, point) => (Math.abs(point.z - z) < Math.abs(near.z - z) ? point : near));
    expect(x).toBeGreaterThan(river.x);
    expect(x - river.x).toBeLessThan(VALLEY.river.bankHalfWidth);
  });
});
