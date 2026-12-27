import { BALANCE } from './balance';
import type { ColdSnapChoice, Colony } from './colony';
import {
  announceDueEvents,
  applyEventChoice,
  coldSnapEvent,
  eventRuntime,
  startColdSnapDay as rollColdSnapDay,
} from './systems/events';

export function startColdSnapDay(colony: Colony): number {
  return rollColdSnapDay(colony);
}

export function coldSnapAnnounceDay(colony: Colony): number {
  return coldSnapEvent.announceDay(colony);
}

export function coldSnapActive(colony: Colony): boolean {
  return coldSnapEvent.isActive(colony);
}

export function announceColdSnap(colony: Colony): Colony {
  return announceDueEvents(colony, () => undefined);
}

export function applyColdSnapChoice(colony: Colony, choice: ColdSnapChoice): Colony {
  if (!eventRuntime(colony, 'coldSnap').announced) return colony;
  return applyEventChoice(colony, 'coldSnap', choice);
}
