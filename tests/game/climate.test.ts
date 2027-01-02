import { describe, expect, it } from 'vitest';
import { createGame } from '../../src/game/step';
import { outdoorTempC } from '../../src/game/climate';
import { coldSnapOf } from '../../src/game/systems/lowFire';

describe('outdoor temperature', () => {
  it('is warmer in late summer than in winter at the same hour', () => {
    const colony = createGame(3);

    expect(outdoorTempC({ ...colony, day: 2, hour: 14 })).toBeGreaterThan(
      outdoorTempC({ ...colony, day: 18, hour: 14 })
    );
  });

  it('is colder at night than in the afternoon', () => {
    const colony = createGame(3);

    expect(outdoorTempC({ ...colony, day: 2, hour: 3 })).toBeLessThan(
      outdoorTempC({ ...colony, day: 2, hour: 15 })
    );
  });

  it('drops during the cold snap', () => {
    const colony = createGame(3);
    const startDay = coldSnapOf(colony).startDay;
    const before = outdoorTempC({ ...colony, day: startDay - 1, hour: 12 });
    const during = outdoorTempC({
      ...colony,
      day: startDay,
      hour: 12,
      events: { ...colony.events, coldSnap: { ...coldSnapOf(colony), announced: true, choice: 'hold' } },
    });

    expect(during).toBeLessThan(before);
  });
});
