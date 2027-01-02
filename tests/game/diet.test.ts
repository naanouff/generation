import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { addStock, createColony, stocksOf, takeStock, type Colony } from '../../src/game/colony';
import { FOOD_IDS, type ResourceId } from '../../src/game/model/resources';
import { dietOf, foodsEaten } from '../../src/game/systems/diet';
import { eatRations, tickHealth } from '../../src/game/systems/needs';

/** Le premier jour de l’an 2. */
const YEAR_TWO = BALANCE.lateSummerDays + BALANCE.autumnDays + BALANCE.winterDays + 1;
const DAYS = BALANCE.dietWindowDays;

/** Une réserve qui ne contient que cela. */
function pantry(colony: Colony, foods: Partial<Record<ResourceId, number>>): Colony {
  const empty = FOOD_IDS.reduce((next, food) => takeStock(next, food, stocksOf(next)[food]), colony);
  return (Object.entries(foods) as Array<[ResourceId, number]>).reduce((next, [food, amount]) => addStock(next, food, amount), empty);
}
const camp = (meals: ResourceId[][], day = YEAR_TWO): Colony => {
  const base = createColony(1);
  return { ...base, day, meals, people: base.people.map((person) => ({ ...person, health: 50 })) };
};
const every = (...foods: ResourceId[]): ResourceId[][] => Array.from({ length: DAYS }, () => foods);
const healing = (colony: Colony): number => tickHealth(colony).people[0]!.health - 50;

describe('varied meals', () => {
  it('notes what the camp ate each evening, and forgets after six days', () => {
    let colony = camp([]);
    colony = eatRations(pantry(colony, { fish: 9 }));
    expect(colony.meals).toEqual([['fish']]);
    for (let day = 0; day < DAYS; day += 1) colony = eatRations(pantry(colony, { meat: 9 }));
    expect(colony.meals).toEqual(every('meat'));
  });

  it('does not count a crumb as a food', () => {
    const colony = eatRations(pantry(camp([]), { fish: 0.01, meat: 9 }));
    expect(colony.meals).toEqual([['meat']]);
  });

  it('notes an evening without a meal', () => {
    expect(eatRations(pantry(camp([]), {})).meals).toEqual([[]]);
  });

  it('counts different foods over the six days, dried as one', () => {
    const colony = camp([['fish'], ['dried'], ['fish', 'fruit'], ['dried'], [], ['dried']]);
    expect([...foodsEaten(colony)].sort()).toEqual(['dried', 'fish', 'fruit']);
    expect(dietOf(colony)).toBe('varied');
  });

  it('heals faster with three foods, as before with two, and only makes up for the day with one', () => {
    expect(healing(camp(every('fish', 'meat', 'fruit')))).toBe(BALANCE.healthRecoverVaried);
    expect(healing(camp(every('fish', 'meat')))).toBe(BALANCE.healthRecover);
    expect(healing(camp(every('dried')))).toBe(BALANCE.healthRecoverSingle);
  });

  it('blames nobody before six days are known', () => {
    expect(dietOf(camp(every('dried').slice(1)))).toBe('plain');
  });

  it('leaves the first year as it is', () => {
    expect(dietOf(camp(every('dried'), YEAR_TWO - 1))).toBe('plain');
    expect(dietOf(camp(every('fish', 'meat', 'fruit'), YEAR_TWO - 1))).toBe('plain');
  });
});
