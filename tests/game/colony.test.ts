import { describe, expect, it } from 'vitest';
import {
  standingCount,
  stocksOf,
  structureById,
} from '../../src/game/colony';
import { tickOutcome } from '../../src/game/step';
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

  it('fails below 2 survivors', () => {
    const colony = createSettledColony(3);
    const lost = tickOutcome({
      ...colony,
      people: colony.people.map((person, index) => ({ ...person, alive: index < 1, health: index < 1 ? 10 : 0 })),
    });
    expect(lost.outcome).toBe('lost');
  });
});
