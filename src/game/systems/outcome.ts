import { BALANCE } from '../balance';
import type { Colony } from '../colony';
import { livingPeople } from '../colony';
import { resolveModifiers } from '../kernel/modifiers';
import { totalRations } from './needs';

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
  const places = resolveModifiers(colony).housingPlaces;
  const birth =
    adults >= BALANCE.birthAdults &&
    totalRations(colony) >= BALANCE.birthRations &&
    places > livingPeople(colony).length;
  return { birth };
}
