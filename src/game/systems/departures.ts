import { BALANCE, STARTING_PEOPLE } from '../balance';
import { livingPeople, type Colony, type Person } from '../colony';
import type { EventSink } from '../kernel/events';
import { dietOf } from './diet';
import { isAtEase } from './fatigue';
import { childrenOf } from './lineage';

/** Les jours qui restent avant son départ, ou null s’il n’y pense pas. */
export function daysBeforeLeaving({ alive, hardDays }: Pick<Person, 'alive' | 'hardDays'>): number | null {
  if (!alive || hardDays < BALANCE.hardLifeDays) return null;
  return BALANCE.hardLifeDays + BALANCE.leavingNoticeDays - hardDays;
}

/** Chaque nuit, un par un : qui vit mal depuis trop longtemps prévient, puis s’en va. */
export function stepDepartures(colony: Colony, emit: EventSink['emit'] = () => undefined): Colony {
  return livingPeople(colony).reduce((next, { id }) => stepPerson(next, id, emit), colony);
}

function stepPerson(colony: Colony, id: string, emit: EventSink['emit']): Colony {
  const person = colony.people.find((entry) => entry.id === id)!;
  const { day } = colony;
  if (!mayLeave(colony, person) || person.health >= BALANCE.hardLifeHealth) {
    if (person.hardDays === 0) return colony;
    if (daysBeforeLeaving(person) !== null) emit({ type: 'personStays', personId: id, day });
    return withPerson(colony, { ...person, hardDays: 0 });
  }
  // On ne prend pas la route couché, et on attend tant que la santé remonte : le compte s’arrête sans s’effacer.
  if (person.illness || isRecovering(colony, person)) return colony;
  const waiting = { ...person, hardDays: person.hardDays + 1 };
  if (waiting.hardDays === BALANCE.hardLifeDays) emit({ type: 'personThinksOfLeaving', personId: id, day });
  if (daysBeforeLeaving(waiting) !== 0) return withPerson(colony, waiting);
  emit({ type: 'personLeft', personId: id, day });
  // Il emporte la tenue qu’il porte.
  return withPerson(colony, { ...waiting, alive: false, leftOn: day, job: null, outfit: null });
}

/** Rien ne lui manque ce soir, et les repas du camp rendent plus de santé que la journée n’en prend. */
function isRecovering(colony: Colony, person: Person): boolean {
  return isAtEase(person) && dietOf(colony) !== 'single';
}

/** Ni Awa, ni Tor, ni le parent d’un enfant ; et jamais si le camp devait s’éteindre de ce départ. */
function mayLeave(colony: Colony, person: Person): boolean {
  if (person.age !== 'adult' || STARTING_PEOPLE.some(({ id }) => id === person.id)) return false;
  if (livingPeople(colony).length <= BALANCE.failSurvivors) return false;
  return !childrenOf(colony.people, person).some(({ alive, age }) => alive && age === 'child');
}

function withPerson(colony: Colony, person: Person): Colony {
  return { ...colony, people: colony.people.map((entry) => (entry.id === person.id ? person : entry)) };
}
