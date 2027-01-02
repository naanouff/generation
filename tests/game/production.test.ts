import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { assignJob, stocksOf, withDryerBuilt, withStocks } from '../../src/game/colony';
import {
  applyProduction,
  gatheringYield,
  woodYield,
} from '../../src/game/production';
import { createSettledColony } from '../support/settledCamp';

describe('colony production', () => {
  it('loses 3 percent of vegetables a day, keeps dried food, and eats what spoils first', () => {
    const colony = {
      ...withStocks(createSettledColony(1), { vegetable: 10, dried: 10, wood: 25 }),
      assignments: { gathering: 0, hunting: 0, fishing: 0, wood: 0, stone: 0, water: 0, drying: 0, scraping: 0, sewing: 0, care: 0, building: 0 },
    };
    const afterEat = applyProduction.consumeFood(colony);
    expect(stocksOf(afterEat).vegetable).toBeCloseTo(10 - (4 * 1 + 2 * 0.6), 5);
    expect(stocksOf(afterEat).dried).toBe(10);

    const spoiled = applyProduction.spoilFood(withStocks(colony, { vegetable: 10, dried: 10, wood: 25 }));
    expect(stocksOf(spoiled).vegetable).toBeCloseTo(9.7, 5);
    expect(stocksOf(spoiled).dried).toBe(10);
  });

  it('gathers 4 in summer, 3 in autumn, and 0 in winter, scaled by assigned workers and yield', () => {
    expect(gatheringYield('lateSummer')).toBe(4);
    expect(gatheringYield('autumn')).toBe(3);
    expect(gatheringYield('winter')).toBe(0);

    let colony = createSettledColony(1);
    colony = assignJob(colony, 'gathering', 1);
    const produced = applyProduction.gather(colony, 'lateSummer');
    expect(stocksOf(produced).vegetable).toBeGreaterThan(stocksOf(colony).vegetable);
  });

  it('dries whatever spoils, most fragile first, without losing a ration', () => {
    let colony = withStocks(createSettledColony(1), { meat: 1, vegetable: 10, dried: 0, wood: 25 });
    colony = applyProduction.runWorkshops(withDryerBuilt(assignJob(colony, 'drying', 1)));
    const stocks = stocksOf(colony);
    expect(stocks.meat).toBeCloseTo(0, 5);
    expect(stocks.vegetable).toBeCloseTo(10 - (4 - BALANCE.meatRation), 5);
    expect(stocks.dried).toBeCloseTo(4, 5);
  });

  it('turns 4 vegetable rations into 4 dried ones, and only after the dryer exists', () => {
    let colony = withStocks(createSettledColony(1), { vegetable: 10, dried: 0, wood: 25 });
    colony = assignJob(colony, 'drying', 1);
    const withoutDryer = applyProduction.runWorkshops(colony);
    expect(stocksOf(withoutDryer).dried).toBe(0);
    expect(stocksOf(withoutDryer).vegetable).toBe(10);

    const withDryer = applyProduction.runWorkshops(withDryerBuilt(colony));
    expect(stocksOf(withDryer).dried).toBe(4);
    expect(stocksOf(withDryer).vegetable).toBe(6);
  });

  it('cuts wood at 5 a day, and 3 under snow', () => {
    expect(woodYield(false)).toBe(5);
    expect(woodYield(true)).toBe(3);
  });
});
