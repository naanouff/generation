import { describe, expect, it } from 'vitest';
import { seasonForDay } from '../../src/game/clock';
import { ambianceColony, dayInSeason } from '../../src/cinematic/ambiance';
import { openColony } from '../../src/game/step';

describe('shot ambiance', () => {
  it.each([
    ['spring', 'spring'],
    ['summer', 'lateSummer'],
    ['autumn', 'autumn'],
    ['winter', 'winter'],
  ] as const)('picks a day in the middle of %s', (season, gameSeason) => {
    expect(seasonForDay(dayInSeason(season))).toBe(gameSeason);
    expect(seasonForDay(dayInSeason(season) - 2)).toBe(gameSeason);
    expect(seasonForDay(dayInSeason(season) + 2)).toBe(gameSeason);
  });

  it('shows an empty, still valley at the shot hour and season', () => {
    const colony = ambianceColony(openColony(1), { hour: 18.5, weather: 'snow', season: 'winter' });
    expect(colony.people).toEqual([]);
    expect(colony.paused).toBe(true);
    expect(colony.hour).toBe(18.5);
    expect(seasonForDay(colony.day)).toBe('winter');
  });
});
