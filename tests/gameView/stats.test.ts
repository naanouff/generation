import { describe, expect, it } from 'vitest';
import { stocksOf, withStocks } from '../../src/game/colony';
import type { StockReason } from '../../src/game/kernel/events';
import type { ResourceId } from '../../src/game/model/resources';
import type { DayFlows } from '../../src/gameView/journal';
import { selectStats } from '../../src/gameView/stats';
import { createSettledColony } from '../support/settledCamp';

describe('statistics', () => {
  it('averages the last seven days only, and tells how long the stock lasts', () => {
    const days = Array.from({ length: 10 }, (_, index) =>
      flows(index + 1, { 'wood:harvest': 5, 'wood:fire': index < 3 ? -100 : -4 })
    );
    const colony = withStocks(createSettledColony(1), { wood: 22 });
    const wood = selectStats(days, colony).topics.find((topic) => topic.id === 'wood')!;
    expect(wood.gainedPerDay).toBeCloseTo(5, 5);
    expect(wood.usedPerDay).toBeCloseTo(4, 5);
    expect(wood.daysLeft).toBeCloseTo(stocksOf(colony).wood / 4, 5);
    expect(wood.days).toHaveLength(10);
  });

  it('counts food in rations and ignores the dryer, which only changes its form', () => {
    const day = flows(1, { 'meat:hunt': 4, 'meat:meal': -1, 'meat:workshop': -2, 'dried:workshop': 3.6 });
    const stats = selectStats([day], createSettledColony(1));
    const food = stats.topics.find((topic) => topic.id === 'food')!;
    expect(food.gainedPerDay).toBeCloseTo(7.2, 5);
    expect(food.usedPerDay).toBeCloseTo(1.8, 5);
    expect(stats.foods.find((entry) => entry.id === 'meat')).toMatchObject({ relief: 72, eatenPerDay: 1 });
    expect(stats.foods.find((entry) => entry.id === 'dried')!.gainedPerDay).toBeCloseTo(3.6, 5);
  });

  it('says nothing about the future before the first settled day', () => {
    const stats = selectStats([], createSettledColony(1));
    expect(stats.averageDays).toBe(0);
    expect(stats.topics.every((topic) => topic.daysLeft === null && topic.days.length === 0)).toBe(true);
  });
});

function flows(day: number, amounts: Record<string, number>): DayFlows {
  return { day, amount: (resource: ResourceId, reason: StockReason) => amounts[`${resource}:${reason}`] ?? 0 };
}
