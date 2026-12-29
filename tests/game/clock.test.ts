import { describe, expect, it } from 'vitest';
import {
  GAME_DAY_SECONDS,
  FIRST_SPRING_DAY,
  createClock,
  seasonForDay,
  setClockPaused,
  setClockSpeed,
  nightSeconds,
  tickClock,
} from '../../src/game/clock';

describe('game clock', () => {
  it('lasts 60 seconds at speed 1, and pause stops the clock', () => {
    let clock = createClock();

    clock = tickClock(clock, GAME_DAY_SECONDS / 2);
    expect(clock.day).toBe(1);
    expect(clock.hour).toBeCloseTo(19, 5);

    clock = setClockPaused(clock, true);
    const paused = tickClock(clock, GAME_DAY_SECONDS);
    expect(paused.day).toBe(1);
    expect(paused.hour).toBeCloseTo(19, 5);

    clock = setClockPaused(clock, false);
    clock = tickClock(clock, GAME_DAY_SECONDS / 2);
    expect(clock.day).toBe(2);
    expect(clock.hour).toBeCloseTo(7, 5);
  });

  it('runs 5 late-summer days, 10 autumn days, 10 winter days, and spring starts on day 26', () => {
    expect(seasonForDay(1)).toBe('lateSummer');
    expect(seasonForDay(5)).toBe('lateSummer');
    expect(seasonForDay(6)).toBe('autumn');
    expect(seasonForDay(15)).toBe('autumn');
    expect(seasonForDay(16)).toBe('winter');
    expect(seasonForDay(25)).toBe('winter');
    expect(seasonForDay(FIRST_SPRING_DAY)).toBe('spring');

    let clock = createClock();
    for (let day = 1; day < FIRST_SPRING_DAY; day += 1) {
      clock = tickClock(clock, GAME_DAY_SECONDS);
    }
    expect(clock.day).toBe(FIRST_SPRING_DAY);
    expect(seasonForDay(clock.day)).toBe('spring');
  });

  it('advances twice as fast at speed 2', () => {
    let clock = setClockSpeed(createClock(), 2);
    clock = tickClock(clock, GAME_DAY_SECONDS / 2);
    expect(clock.day).toBe(2);
  });

  it('leaves 7.5 seconds of night at speed 4', () => {
    expect(nightSeconds(1)).toBe(30);
    expect(nightSeconds(4)).toBe(7.5);
  });
});
