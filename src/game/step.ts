import { BALANCE } from './balance';
import {
  daysCrossed,
  seasonForDay,
  setClockPaused,
  setClockSpeed,
  tickClock,
  workDayHours,
  workHoursBetween,
  type GameSpeed,
} from './clock';
import { announceColdSnap, applyColdSnapChoice, coldSnapActive } from './coldSnap';
import {
  changeAssignment,
  createColony,
  livingPeople,
  syncJobs,
  type BuildingKind,
  type ColdSnapChoice,
  type Colony,
  type Job,
} from './colony';
import { advanceConstruction, startConstruction } from './construction';
import { applyCold, applyNeedsForHours, tickHealth, totalRations } from './needs';
import {
  burnFire,
  chopWood,
  consumeFood,
  dry,
  gather,
  hunt,
  spoilFresh,
} from './production';

export type GameCommand =
  | { type: 'speed'; speed: GameSpeed }
  | { type: 'togglePause' }
  | { type: 'assign'; job: Job; delta: number }
  | { type: 'build'; kind: BuildingKind }
  | { type: 'coldSnap'; choice: ColdSnapChoice }
  | { type: 'restart'; seed?: number };

export function createGame(seed: number): Colony {
  return announceColdSnap(createColony(seed));
}

export function applyCommand(colony: Colony, command: GameCommand): Colony {
  if (command.type === 'restart') {
    return createGame(command.seed ?? colony.seed);
  }
  if (command.type === 'coldSnap') {
    return applyColdSnapChoice(colony, command.choice);
  }
  if (colony.outcome !== 'playing') return colony;
  if (command.type === 'speed') {
    return {
      ...colony,
      ...setClockSpeed(clockOf(colony), command.speed),
      paused: command.speed === 0,
      pauseReason: command.speed === 0 ? colony.pauseReason : null,
    };
  }
  if (command.type === 'togglePause') {
    if (colony.coldSnap.announced && !colony.coldSnap.choice) return colony;
    const paused = !colony.paused;
    return { ...colony, ...setClockPaused(clockOf(colony), paused), paused, pauseReason: paused ? colony.pauseReason : null };
  }
  if (command.type === 'assign') {
    return changeAssignment(colony, command.job, command.delta);
  }
  return startConstruction(colony, command.kind);
}

export function tickGame(colony: Colony, deltaSeconds: number): Colony {
  if (colony.outcome !== 'playing') return colony;
  const before = clockOf(colony);
  const after = tickClock(before, deltaSeconds);
  const hours = (after.day - before.day) * 24 + (after.hour - before.hour);
  let next: Colony = applyNeedsForHours(colony, hours);
  next = advanceConstruction(next, workHoursBetween(before, after) / workDayHours());
  next = { ...next, day: after.day, hour: after.hour, speed: after.speed, paused: after.paused };
  if (
    livingPeople(next).length < livingPeople(colony).length &&
    next.outcome === 'playing'
  ) {
    next = { ...next, paused: true, pauseReason: 'death' };
  }
  const crossed = daysCrossed(before, after);
  for (let step = 0; step < crossed; step += 1) {
    next = finishDay({ ...next, day: before.day + step });
    next = { ...next, day: before.day + step + 1 };
    next = tickOutcome(next);
    next = announceIfNeeded(next);
    if (next.outcome !== 'playing') break;
  }
  return next;
}

export function resolveDay(colony: Colony): Colony {
  return finishDay(applyNeedsForHours(colony, 24));
}

function finishDay(colony: Colony): Colony {
  if (colony.outcome !== 'playing') return colony;
  const season = seasonForDay(colony.day);
  const snap = coldSnapActive(colony);
  let next = syncJobs(colony);
  next = gather(next, season);
  next = hunt(next, season, snap);
  next = chopWood(next, season === 'winter' || snap);
  next = dry(next);
  const burned = burnFire(next, snap);
  next = burned.colony;
  next = consumeFood(next);
  next = spoilFresh(next);
  next = applyCold(next, burned.fireLit);
  next = tickHealth(next);
  const died = livingPeople(colony).length > livingPeople(next).length;
  next = syncJobs(next);
  if (died && next.outcome === 'playing') {
    next = { ...next, paused: true, pauseReason: 'death' };
  }
  return next;
}

export function tickOutcome(colony: Colony): Colony {
  if (livingPeople(colony).length < BALANCE.failSurvivors) {
    return { ...colony, outcome: 'lost', paused: true };
  }
  if (colony.day >= BALANCE.springDay) {
    const report = springBirth(colony);
    return { ...colony, outcome: 'won', paused: true, birth: report.birth };
  }
  return colony;
}

export function springBirth(colony: Colony): { birth: boolean } {
  const adults = livingPeople(colony).filter((person) => person.age === 'adult').length;
  const places = colony.hutCount * BALANCE.hutPlaces;
  const birth =
    adults >= BALANCE.birthAdults &&
    totalRations(colony) >= BALANCE.birthRations &&
    places > livingPeople(colony).length;
  return { birth };
}

function announceIfNeeded(colony: Colony): Colony {
  return announceColdSnap(colony);
}

function clockOf(colony: Colony) {
  return {
    day: colony.day,
    hour: colony.hour,
    speed: colony.speed,
    paused: colony.paused,
  };
}
