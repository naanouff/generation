import { BALANCE } from '../balance';
import type { Colony } from '../colony';
import { livingPeople } from '../colony';

export function tickOutcome(colony: Colony): Colony {
  if (livingPeople(colony).length < BALANCE.failSurvivors) {
    return { ...colony, outcome: 'lost', paused: true };
  }
  return colony;
}
