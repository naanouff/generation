import { BALANCE } from './balance';
import type { ColdSnapChoice, Colony } from './colony';
import { rngInt } from './rng';

export function startColdSnapDay(colony: Colony): number {
  return rngInt(colony.rng, BALANCE.coldSnapFirstDay, BALANCE.coldSnapLastDay).value;
}

export function coldSnapAnnounceDay(colony: Colony): number {
  return colony.coldSnap.startDay - 1;
}

export function coldSnapActive(colony: Colony): boolean {
  return (
    colony.day >= colony.coldSnap.startDay &&
    colony.day < colony.coldSnap.startDay + BALANCE.coldSnapDays
  );
}

export function announceColdSnap(colony: Colony): Colony {
  if (colony.coldSnap.announced || colony.day !== coldSnapAnnounceDay(colony)) {
    return colony;
  }
  return {
    ...colony,
    paused: true,
    pauseReason: 'event',
    coldSnap: { ...colony.coldSnap, announced: true },
  };
}

export function applyColdSnapChoice(colony: Colony, choice: ColdSnapChoice): Colony {
  if (!colony.coldSnap.announced) return colony;
  return {
    ...colony,
    paused: false,
    pauseReason: null,
    coldSnap: { ...colony.coldSnap, choice },
  };
}
