import { BALANCE } from './balance';

export const GAME_DAY_SECONDS = BALANCE.gameDaySeconds;

export type Season = 'lateSummer' | 'autumn' | 'winter' | 'spring';
export type SeasonSpan = { year: number; season: Season; firstDay: number; days: number };
/** L’arrêt n’est pas une vitesse : seul `paused` le dit, et la vitesse attend la reprise. */
export type GameSpeed = 1 | 2 | 4;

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

type SeasonLength = { season: Season; days: number };

/** La partie s’ouvre en fin d’été : sa première année n’a pas de printemps. */
const FIRST_YEAR: readonly SeasonLength[] = [
  { season: 'lateSummer', days: BALANCE.lateSummerDays },
  { season: 'autumn', days: BALANCE.autumnDays },
  { season: 'winter', days: BALANCE.winterDays },
];
const LATER_YEAR: readonly SeasonLength[] = (['spring', 'lateSummer', 'autumn', 'winter'] as const).map((season) => ({
  season,
  days: BALANCE.seasonDays,
}));
export const YEAR_DAYS = lengthOf(LATER_YEAR);

export const FIRST_SPRING_DAY = 1 + lengthOf(FIRST_YEAR);

/** Le seul endroit qui traduit un jour en année et en saison, pour les règles comme pour l’image. */
export function seasonSpan(day: number): SeasonSpan {
  const year = yearOf(day);
  const seasons = seasonsOf(year);
  return seasons.find((span) => day < span.firstDay + span.days) ?? seasons[seasons.length - 1]!;
}

export function seasonForDay(day: number): Season {
  return seasonSpan(day).season;
}

/** Une année s’ouvre au printemps, sauf la première. */
export function yearOf(day: number): number {
  return day < FIRST_SPRING_DAY ? 1 : 2 + Math.floor((day - FIRST_SPRING_DAY) / YEAR_DAYS);
}

export function firstDayOfYear(year: number): number {
  return year <= 1 ? 1 : FIRST_SPRING_DAY + (year - 2) * YEAR_DAYS;
}

/** Où l’on en est de l’année, de 0 à 1, et où chaque saison y commence. */
export function yearProgress(day: number, hour: number): { done: number; seasonStarts: number[] } {
  const year = yearOf(day);
  const firstDay = firstDayOfYear(year);
  const days = firstDayOfYear(year + 1) - firstDay;
  return {
    done: (day - firstDay + hour / 24) / days,
    seasonStarts: seasonsOf(year).map((span) => (span.firstDay - firstDay) / days),
  };
}

/** Le premier jour d’une saison, ou null si l’année ne l’a pas. */
export function seasonStart(year: number, season: Season): number | null {
  return seasonsOf(year).find((span) => span.season === season)?.firstDay ?? null;
}

function seasonsOf(year: number): SeasonSpan[] {
  let firstDay = firstDayOfYear(year);
  return (year <= 1 ? FIRST_YEAR : LATER_YEAR).map(({ season, days }) => {
    const span = { year, season, firstDay, days };
    firstDay += days;
    return span;
  });
}

function lengthOf(seasons: readonly SeasonLength[]): number {
  return seasons.reduce((sum, { days }) => sum + days, 0);
}

export function isWorkHour(hour: number): boolean {
  return hour >= BALANCE.workStartHour && hour < BALANCE.workEndHour;
}

export function setClockPaused(clock: GameClock, paused: boolean): GameClock {
  return { ...clock, paused };
}

export function setClockSpeed(clock: GameClock, speed: GameSpeed): GameClock {
  return { ...clock, speed };
}

export function tickClock(clock: GameClock, deltaSeconds: number): GameClock {
  if (clock.paused || deltaSeconds <= 0) return clock;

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

export function workHoursBetween(before: GameClock, after: GameClock): number {
  const startAbs = before.day * 24 + before.hour;
  const endAbs = after.day * 24 + after.hour;
  let hours = 0;
  for (let day = before.day; day <= after.day; day += 1) {
    const dayStart = day * 24;
    const spanStart = Math.max(startAbs, dayStart + BALANCE.workStartHour);
    const spanEnd = Math.min(endAbs, dayStart + BALANCE.workEndHour);
    hours += Math.max(0, spanEnd - spanStart);
  }
  return hours;
}

export function workDayHours(): number {
  return BALANCE.workEndHour - BALANCE.workStartHour;
}

export function nightSeconds(gameSpeed: number): number {
  const nightHours = 24 - workDayHours();
  return ((nightHours / 24) * GAME_DAY_SECONDS) / Math.max(1, gameSpeed);
}
