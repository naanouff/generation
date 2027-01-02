import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { stocksOf, withStocks, type Colony } from '../../src/game/colony';
import { FOOD_IDS, rationsIn, RESOURCE_DEFS, type ResourceId } from '../../src/game/model/resources';
import { eatRations } from '../../src/game/systems/needs';
import { regrowNodes } from '../../src/game/systems/harvesting';
import { createColony } from '../../src/game/colony';

describe('what each food is worth', () => {
  it.each([
    ['fruit', 28],
    ['vegetable', 40],
    ['egg', 52],
    ['meat', 72],
    ['fish', 48],
  ] as Array<[ResourceId, number]>)('takes %s for %i hunger points a unit', (food, relief) => {
    const half = 0.5;
    const fed = eatRations(hungry({ [food]: half }));
    expect(80 - fed.people[0]!.hunger).toBeCloseTo(relief * half, 5);
  });

  it('eats less of a rich food for the same full meal', () => {
    const eaten = (food: ResourceId) => 10 - stocksOf(eatRations(hungry({ [food]: 10 })))[food];
    expect(eaten('meat')).toBeCloseTo(BALANCE.adultRation / BALANCE.meatRation, 5);
    expect(eaten('fruit')).toBeCloseTo(BALANCE.adultRation / BALANCE.fruitRation, 5);
    expect(eatRations(hungry({ meat: 10 })).people[0]!.hunger).toBeCloseTo(80 - BALANCE.hungerRecover, 5);
  });

  it('completes a meal with the next food, the most fragile first', () => {
    const left = stocksOf(eatRations(hungry({ meat: 0.1, vegetable: 5, dried: 5 })));
    expect(left.meat).toBeCloseTo(0, 5);
    expect(left.vegetable).toBeCloseTo(5 - (1 - 0.1 * BALANCE.meatRation), 5);
    expect(left.dried).toBe(5);
    const rates = FOOD_IDS.map((id) => RESOURCE_DEFS[id].spoilRatePerDay);
    expect(rates).toEqual([...rates].sort((a, b) => b - a));
  });

  it('counts a mixed pantry in rations', () => {
    expect(rationsIn(stocksOf(hungry({ meat: 2, fruit: 10 })))).toBeCloseTo(2 * 1.8 + 10 * 0.7, 5);
  });

  it('lays eggs again in season, never past a full nest', () => {
    const colony = createColony(1);
    const robbed = {
      ...colony,
      resourceNodes: colony.resourceNodes.map((node) => (node.kind === 'nest' ? { ...node, remaining: 0 } : node)),
    };
    const nest = (at: Colony) => at.resourceNodes.find((node) => node.kind === 'nest')!.remaining;
    expect(nest(regrowNodes(robbed))).toBe(BALANCE.nestLaysPerDay);
    expect(nest(regrowNodes(colony))).toBe(BALANCE.nestAmount);
    expect(nest(regrowNodes({ ...robbed, day: 18 }))).toBe(0);
  });
});

function hungry(stocks: Partial<Record<ResourceId, number>>): Colony {
  const colony = withStocks(createColony(1), stocks);
  const [first] = colony.people;
  return { ...colony, people: [{ ...first!, hunger: 80 }] };
}
