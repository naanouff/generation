import { describe, expect, it } from 'vitest';
import { seasonForDay } from '../../src/game/clock';
import { ambianceColony, clockLabel, dayInSeason, fallPlace, fogLift } from '../../src/cinematic/ambiance';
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

  it.each([
    [0, '0 h 00'],
    [9, '9 h 00'],
    [17.5, '17 h 30'],
    [23.75, '23 h 45'],
  ])('reads %s on the clock as %s', (hour, label) => {
    expect(clockLabel(hour)).toBe(label);
  });

  it('shows an empty, still valley at the shot hour and season', () => {
    const colony = ambianceColony(openColony(1), { hour: 18.5, weather: 'snow', season: 'winter' });
    expect(colony.people).toEqual([]);
    expect(colony.paused).toBe(true);
    expect(colony.hour).toBe(18.5);
    expect(seasonForDay(colony.day)).toBe('winter');
  });
});

describe('where the snow falls', () => {
  const ground = { x: 400, y: 0, z: 0 };
  const key = (height: number) => ({ t: 0, eye: [400, height, 50] as const, target: [400, 5, -10] as const, fov: 45, focus: 10 });

  it('falls on the set when the camera is low', () => {
    expect(fallPlace([key(2)] as never, ground)).toEqual(ground);
  });

  it('moves in front of a camera that films from above', () => {
    expect(fallPlace([key(30), key(20)] as never, ground)).toEqual({ x: 400, y: 8, z: 35 });
    expect(fogLift([key(30), key(20)] as never, 0)).toBe(15);
    expect(fogLift([key(2)] as never, 0)).toBe(0);
  });
});
