import { standingCount, type Colony } from '../colony';
import type { EventSink } from '../kernel/events';
import { milestoneOf } from './milestone';

/** L’ère demande deux choses, dans l’ordre que le joueur veut : un camp tenu, et son grenier. */
export function eraIsOver(colony: Colony): boolean {
  return standingCount(colony, 'granary') > 0 && milestoneOf(colony).reachedOn !== null;
}

export function announceEraEnd(before: Colony, after: Colony, emit: EventSink['emit']): void {
  if (eraIsOver(after) && !eraIsOver(before)) emit({ type: 'eraEnded', day: after.day });
}
