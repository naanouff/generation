import { BALANCE } from './balance';

export const GAME_DAY_SECONDS = BALANCE.gameDaySeconds;
export const SPRING_DAY = BALANCE.springDay;

export type Season = 'lateSummer' | 'autumn' | 'winter' | 'spring';
export type GameSpeed = 0 | 1 | 2 | 4;

export type GameClock = {
  day: number;
  hour: number;
  speed: GameSpeed;
  paused: boolean;
};

export function createClock(): GameClock {
  return {
    day: 1,
    hour: BALANCE.startHour,
    speed: 1,
    paused: false,
  };
}

export function seasonForDay(day: number): Season {
  if (day <= BALANCE.lateSummerDays) return 'lateSummer';
  if (day <= BALANCE.lateSummerDays + BALANCE.autumnDays) return 'autumn';
  if (day < BALANCE.springDay) return 'winter';
  return 'spring';
}

export function isWorkHour(hour: number): boolean {
  return hour >= BALANCE.workStartHour && hour < BALANCE.workEndHour;
}

export function setClockPaused(clock: GameClock, paused: boolean): GameClock {
  return { ...clock, paused };
}

export function setClockSpeed(clock: GameClock, speed: GameSpeed): GameClock {
  return { ...clock, speed, paused: speed === 0 ? true : clock.paused };
}

export function tickClock(clock: GameClock, deltaSeconds: number): GameClock {
  if (clock.paused || clock.speed === 0 || deltaSeconds <= 0) return clock;

  const hoursPerSecond = 24 / GAME_DAY_SECONDS;
  let hour = clock.hour + deltaSeconds * clock.speed * hoursPerSecond;
  let day = clock.day;
  while (hour >= 24) {
    hour -= 24;
    day += 1;
  }
  return { ...clock, day, hour };
}

export function daysCrossed(before: GameClock, after: GameClock): number {
  return Math.max(0, after.day - before.day);
}
