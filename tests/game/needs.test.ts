import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { stocksOf, withStocks } from '../../src/game/colony';
import { applyNeeds, dailyRationNeed, eatRations } from '../../src/game/needs';
import { fireWoodCost } from '../../src/game/production';
import { resolveDay } from '../../src/game/step';
import { createSettledColony } from '../support/settledCamp';

describe('colony needs', () => {
  it('feeds an adult 1 ration a day, a child 0.6, and raises hunger when the stock is empty', () => {
    const colony = createSettledColony(1);
    expect(dailyRationNeed(colony.people[0]!)).toBe(BALANCE.adultRation);
    expect(dailyRationNeed(colony.people[4]!)).toBe(BALANCE.childRation);

    const fed = eatRations(withStocks(colony, { fresh: 20, dried: 0, wood: stocksOf(colony).wood }), 1);
    expect(stocksOf(fed).fresh).toBeCloseTo(20 - (4 * 1 + 2 * 0.6), 5);
    expect(fed.people.every((person) => person.hunger === 0)).toBe(true);

    const starved = resolveDay(withStocks(colony, { fresh: 0, dried: 0, wood: stocksOf(colony).wood }));
    expect(starved.people.every((person) => person.hunger === BALANCE.hungerWhenStarving)).toBe(true);
  });

  it('halves work yield when hunger is above 50, and drops health when hunger or cold stays high', () => {
    const colony = createSettledColony(1);
    const hungry = {
      ...colony,
      people: colony.people.map((person, index) =>
        index === 0 ? { ...person, hunger: 51, health: 100 } : person
      ),
    };
    expect(applyNeeds.workYield(hungry.people[0]!)).toBe(BALANCE.adultYield / 2);

    const starving = applyNeeds.tickHealth({
      ...colony,
      people: colony.people.map((person, index) =>
        index === 0 ? { ...person, hunger: 100, health: 40 } : person
      ),
    });
    expect(starving.people[0]!.health).toBe(20);

    const freezing = applyNeeds.tickHealth({
      ...colony,
      people: colony.people.map((person, index) =>
        index === 0 ? { ...person, cold: 51, health: 40 } : person
      ),
    });
    expect(freezing.people[0]!.health).toBe(30);
  });

  it('burns 1 wood in summer, 2 in autumn, 4 in winter, and twice that during the cold snap', () => {
    expect(fireWoodCost('lateSummer', false)).toBe(1);
    expect(fireWoodCost('autumn', false)).toBe(2);
    expect(fireWoodCost('winter', false)).toBe(4);
    expect(fireWoodCost('winter', true)).toBe(8);
  });
});
