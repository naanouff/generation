import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { createColony, housingPlacesOf, withDryerBuilt } from '../../src/game/colony';
import { mergeModifiers, resolveModifiers } from '../../src/game/kernel/modifiers';
import { coldSnapOf } from '../../src/game/systems/lowFire';

describe('colony modifiers', () => {
  it('starts with housing from standing huts, drying locked, and no event offsets', () => {
    const colony = createColony(1);
    const modifiers = resolveModifiers(colony);

    expect(modifiers.outdoorTempOffsetC).toBe(0);
    expect(modifiers.weatherOverride).toBeNull();
    expect(modifiers.fireWoodFactor).toBe(1);
    expect(modifiers.housingPlaces).toBe(housingPlacesOf(colony));
    expect(modifiers.unlockedJobs.has('drying')).toBe(false);
    expect(modifiers.unlockedJobs.has('gathering')).toBe(true);
    expect(modifiers.blockedJobs.size).toBe(0);
    expect(modifiers.rationPlan).toBeNull();
  });

  it('combines temperature offsets, fire wood multipliers, blocked jobs, housing places, unlocked jobs, and ration plans from multiple systems', () => {
    const merged = mergeModifiers(
      {
        outdoorTempOffsetC: -4,
        fireWoodFactor: 2,
        blockedJobs: new Set(['hunting']),
        housingPlaces: 6,
        unlockedJobs: new Set(['gathering', 'hunting', 'wood', 'building']),
      },
      {
        outdoorTempOffsetC: -6,
        weatherOverride: 'snow',
        fireWoodFactor: 2,
        blockedJobs: new Set(['gathering']),
        housingPlaces: 3,
        unlockedJobs: new Set(['drying']),
        rationPlan: { intake: 0.6, hungerRise: 10 },
      }
    );

    expect(merged.outdoorTempOffsetC).toBe(-10);
    expect(merged.weatherOverride).toBe('snow');
    expect(merged.fireWoodFactor).toBe(4);
    expect([...merged.blockedJobs].sort()).toEqual(['gathering', 'hunting']);
    expect(merged.housingPlaces).toBe(9);
    expect(merged.unlockedJobs.has('drying')).toBe(true);
    expect(merged.unlockedJobs.has('gathering')).toBe(true);
    expect(merged.rationPlan).toEqual({ intake: 0.6, hungerRise: 10 });
  });

  it('reads cold-snap and dryer contributions without a caller naming those systems', () => {
    const colony = createColony(3);
    const startDay = coldSnapOf(colony).startDay;
    const during = resolveModifiers({
      ...withDryerBuilt(colony),
      day: startDay,
      events: { ...colony.events, coldSnap: { ...coldSnapOf(colony), announced: true, choice: 'ration' } },
    });

    expect(during.outdoorTempOffsetC).toBe(-BALANCE.coldSnapDropC);
    expect(during.weatherOverride).toBe('snow');
    expect(during.fireWoodFactor).toBe(BALANCE.coldSnapFireFactor);
    expect(during.blockedJobs.has('hunting')).toBe(true);
    expect(during.unlockedJobs.has('drying')).toBe(true);
    expect(during.rationPlan).toEqual({
      intake: BALANCE.rationedIntake,
      hungerRise: BALANCE.rationHungerRise,
    });
  });
});
