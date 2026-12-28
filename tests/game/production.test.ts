import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { assignJob, stocksOf, withDryerBuilt, withStocks } from '../../src/game/colony';
import {
  applyProduction,
  gatheringYield,
  huntingYield,
  woodYield,
} from '../../src/game/production';
import { createRng } from '../../src/game/rng';
import { createSettledColony } from '../support/settledCamp';

describe('colony production', () => {
  it('loses 3 percent of fresh food a day, keeps dried food, and eats fresh food first', () => {
    const colony = {
      ...withStocks(createSettledColony(1), { fresh: 10, dried: 10, wood: 25 }),
      assignments: { gathering: 0, hunting: 0, wood: 0, stone: 0, water: 0, drying: 0, building: 0 },
    };
    const afterEat = applyProduction.consumeFood(colony);
    expect(stocksOf(afterEat).fresh).toBeCloseTo(10 - (4 * 1 + 2 * 0.6), 5);
    expect(stocksOf(afterEat).dried).toBe(10);

    const spoiled = applyProduction.spoilFresh(withStocks(colony, { fresh: 10, dried: 10, wood: 25 }));
    expect(stocksOf(spoiled).fresh).toBeCloseTo(9.7, 5);
    expect(stocksOf(spoiled).dried).toBe(10);
  });

  it('gathers 4 in summer, 3 in autumn, and 0 in winter, scaled by assigned workers and yield', () => {
    expect(gatheringYield('lateSummer')).toBe(4);
    expect(gatheringYield('autumn')).toBe(3);
    expect(gatheringYield('winter')).toBe(0);

    let colony = createSettledColony(1);
    colony = assignJob(colony, 'gathering', 1);
    const produced = applyProduction.gather(colony, 'lateSummer');
    expect(stocksOf(produced).fresh).toBeGreaterThan(stocksOf(colony).fresh);
  });

  it('keeps the same hunt for the same seed', () => {
    const first = huntingYield(createRng(42), 'lateSummer', false);
    const second = huntingYield(createRng(42), 'lateSummer', false);
    expect(first.amount).toBe(second.amount);
    expect(first.rng.state).toBe(second.rng.state);
    expect(first.amount).toBeGreaterThanOrEqual(0);
    expect(first.amount).toBeLessThanOrEqual(6);
  });

  it('turns 4 fresh rations into 4 dried ones, and only after the dryer exists', () => {
    let colony = withStocks(createSettledColony(1), { fresh: 10, dried: 0, wood: 25 });
    colony = assignJob(colony, 'drying', 1);
    const withoutDryer = applyProduction.runWorkshops(colony);
    expect(stocksOf(withoutDryer).dried).toBe(0);
    expect(stocksOf(withoutDryer).fresh).toBe(10);

    const withDryer = applyProduction.runWorkshops(withDryerBuilt(colony));
    expect(stocksOf(withDryer).dried).toBe(4);
    expect(stocksOf(withDryer).fresh).toBe(6);
  });

  it('cuts wood at 5 a day, and 3 under snow', () => {
    expect(woodYield(false)).toBe(5);
    expect(woodYield(true)).toBe(3);
  });
});
