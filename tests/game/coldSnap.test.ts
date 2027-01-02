import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { createColony } from '../../src/game/colony';
import {
  announceColdSnap,
  applyColdSnapChoice,
  coldSnapActive,
  startColdSnapDay,
} from '../../src/game/coldSnap';
import { dailyRationNeed } from '../../src/game/needs';
import { coldSnapOf } from '../../src/game/systems/lowFire';

describe('cold snap', () => {
  it('is announced one day ahead, lasts 3 days in the first year, and rationing cuts intake to 0.6 while hunger rises', () => {
    const colony = createColony(7);
    const startDay = startColdSnapDay(colony);
    expect(startDay).toBeGreaterThanOrEqual(18);
    expect(startDay).toBeLessThanOrEqual(23);

    const announced = announceColdSnap({ ...colony, day: startDay - 1 });
    expect(coldSnapOf(announced).announced).toBe(true);
    expect(announced.paused).toBe(true);
    expect(announced.pauseReason).toBe('event');

    const chosen = applyColdSnapChoice(announced, 'ration');
    expect(coldSnapOf(chosen).choice).toBe('ration');
    expect(dailyRationNeed(chosen.people[0]!, chosen)).toBe(BALANCE.rationedIntake);

    const active = { ...chosen, day: startDay };
    expect(coldSnapActive(active)).toBe(true);
    expect(coldSnapActive({ ...active, day: startDay + 2 })).toBe(true);
    expect(coldSnapActive({ ...active, day: startDay + 3 })).toBe(false);
    expect(BALANCE.coldSnapDays).toBe(3);
    expect(BALANCE.rationHungerRise).toBe(10);
  });
});
