import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { emptyToll, stocksOf, withStocks, type Colony } from '../../src/game/colony';
import { applyNeeds, dailyRationNeed, eatRations } from '../../src/game/needs';
import { deathCause, mainHealthCause } from '../../src/game/systems/needs';
import { fireWoodCost } from '../../src/game/production';
import { resolveDay } from '../../src/game/step';
import { createSettledColony } from '../support/settledCamp';

describe('colony needs', () => {
  it('feeds an adult 1 ration a day, a child 0.6, and raises hunger when the stock is empty', () => {
    const colony = createSettledColony(1);
    expect(dailyRationNeed(colony.people[0]!)).toBe(BALANCE.adultRation);
    expect(dailyRationNeed(colony.people[4]!)).toBe(BALANCE.childRation);

    const fed = eatRations(withStocks(colony, { vegetable: 20, dried: 0, wood: stocksOf(colony).wood }), 1);
    expect(stocksOf(fed).vegetable).toBeCloseTo(20 - (4 * 1 + 2 * 0.6), 5);
    expect(fed.people.every((person) => person.hunger === 0)).toBe(true);

    const starved = resolveDay(withStocks(colony, { vegetable: 0, dried: 0, wood: stocksOf(colony).wood }));
    expect(starved.people.every((person) => person.hunger === BALANCE.hungerWhenStarving)).toBe(true);
  });

  it('relieves hunger in proportion to a partial meal instead of eating the food for nothing', () => {
    const colony = createSettledColony(1);
    const hungry = {
      ...withStocks(colony, { vegetable: 0.6, dried: 0, wood: 0 }),
      people: colony.people.slice(0, 1).map((person) => ({ ...person, hunger: 60 })),
    };
    const fed = eatRations(hungry, 1);
    expect(stocksOf(fed).vegetable).toBeCloseTo(0, 5);
    expect(fed.people[0]!.hunger).toBeCloseTo(60 - BALANCE.hungerRecover * 0.6, 5);
  });

  it('makes up for one missed meal within two fed days', () => {
    const stocked = (vegetable: number) => (colony: Colony) => withStocks(colony, { vegetable, dried: 0, wood: 40, water: 12 });
    let colony = resolveDay(stocked(0)(createSettledColony(1)));
    expect(colony.people[0]!.hunger).toBe(BALANCE.hungerWhenStarving);
    colony = resolveDay(stocked(30)(colony));
    colony = resolveDay(stocked(30)(colony));
    expect(colony.people[0]!.hunger).toBe(0);
  });

  it('counts the health each need takes, so a death can name its cause', () => {
    const colony = createSettledColony(1);
    const starving = applyNeeds.tickHealth({
      ...colony,
      people: colony.people.map((person) => ({ ...person, hunger: 100, cold: 60 })),
    });
    expect(starving.people[0]!.toll).toEqual({
      hunger: BALANCE.hungerHealthLoss,
      thirst: 0,
      cold: BALANCE.coldHealthLoss,
      heat: 0,
      fever: 0,
      stomach: 0,
      languor: 0,
    });
    expect(mainHealthCause(starving.people[0]!)).toBe('hunger');
    expect(mainHealthCause(colony.people[0]!)).toBeNull();
  });

  it('names what killed, not the small hunger healed day after day', () => {
    const dayWith = (colony: Colony, water: number) =>
      resolveDay(withStocks(colony, { vegetable: 30, dried: 0, wood: 40, water }));
    let colony = createSettledColony(1);
    for (let day = 0; day < 60; day += 1) colony = dayWith(colony, 12);
    const [healthy] = colony.people;
    expect(healthy!.toll.hunger).toBeGreaterThan(100);
    expect(healthy!.wounds.hunger).toBeLessThan(5);
    for (let day = 0; day < 10; day += 1) colony = dayWith(colony, 0);
    const [dead] = colony.people;
    expect(dead!.alive).toBe(false);
    expect(dead!.toll.hunger).toBeGreaterThan(dead!.toll.thirst);
    expect(deathCause(dead!)).toBe('thirst');
  });

  it('keeps the wound that hurt as the cause while small hungers come and go', () => {
    const [person] = createSettledColony(1).people;
    let colony: Colony = {
      ...createSettledColony(1),
      people: [{ ...person!, health: 65, wounds: { ...emptyToll(), thirst: 35 } }],
    };
    for (let day = 0; day < 5; day += 1) colony = resolveDay(withStocks(colony, { vegetable: 30, dried: 0, wood: 40, water: 12 }));
    expect(colony.people[0]!.health).toBeLessThan(100);
    expect(mainHealthCause(colony.people[0]!)).toBe('thirst');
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
