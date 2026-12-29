import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import {
  standingCount,
  stocksOf,
  structureById,
  withStandingHuts,
  withStocks,
} from '../../src/game/colony';
import { springBirth, tickOutcome } from '../../src/game/step';
import { createSettledColony } from '../support/settledCamp';

describe('colony outcome', () => {
  it('starts with six named inhabitants, 20 fresh rations, 25 wood, 2 huts and no dryer', () => {
    const colony = createSettledColony(3);
    expect(colony.people).toHaveLength(6);
    expect(colony.people.every((person) => person.name.length > 0)).toBe(true);
    expect(colony.people.filter((person) => person.age === 'adult')).toHaveLength(2);
    expect(colony.people.filter((person) => person.age === 'adolescent')).toHaveLength(2);
    expect(colony.people.filter((person) => person.age === 'child')).toHaveLength(2);
    expect(stocksOf(colony).vegetable).toBe(20);
    expect(stocksOf(colony).wood).toBe(25);
    expect(standingCount(colony, 'hut')).toBe(2);
    expect(structureById(colony, 'dryer')).toBeUndefined();
    expect(colony.day).toBe(1);
    expect(colony.hour).toBe(7);
  });

  it('fails below 2 survivors, and wins by reaching spring', () => {
    const colony = createSettledColony(3);
    const lost = tickOutcome({
      ...colony,
      people: colony.people.map((person, index) => ({ ...person, alive: index < 1, health: index < 1 ? 10 : 0 })),
    });
    expect(lost.outcome).toBe('lost');

    const won = tickOutcome({ ...colony, day: 26 });
    expect(won.outcome).toBe('won');
  });

  it('records a birth at the spring report only with 2 living adults, 15 rations, and a free hut place', () => {
    const colony = createSettledColony(3);
    expect(springBirth(colony).birth).toBe(false);

    const ready = springBirth(
      withStocks(withStandingHuts(colony, 3), { vegetable: 10, dried: 5, wood: 4 })
    );
    expect(ready.birth).toBe(true);
    expect(BALANCE.birthRations).toBe(15);
  });
});
