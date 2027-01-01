import { BALANCE } from '../balance';
import { firstDayOfYear, YEAR_DAYS } from '../clock';
import type { Colony, Person } from '../colony';
import type { EventSink } from '../kernel/events';

/** Ce que l’ère demande avant de passer à la suite : assez d’habitants, assez longtemps. */
export type Milestone = {
  people: number;
  peopleNeeded: number;
  /** Les jours tenus sans interruption, avec leur fraction. */
  heldDays: number;
  daysNeeded: number;
  /** Le jour où la durée a été tenue. Acquis, même si le camp se vide ensuite. */
  reachedOn: number | null;
};

/** Tout se lit dans les arrivées, les morts et les départs : rien de plus à garder avec la partie. */
export function milestoneOf(colony: Colony): Milestone {
  const { milestonePeople: peopleNeeded } = BALANCE;
  const daysNeeded = BALANCE.milestoneYears * YEAR_DAYS;
  const today = colony.day + colony.hour / 24;
  const days = [...new Set(colony.people.flatMap((person) => [arrivalDay(person), lastDay(person) ?? 1]))]
    .filter((day) => day <= colony.day)
    .sort((left, right) => left - right);
  let since: number | null = null;
  let reachedOn: number | null = null;
  const holdUntil = (day: number): void => {
    if (since !== null && day - since >= daysNeeded) reachedOn ??= since + daysNeeded;
  };
  for (const day of days) {
    holdUntil(day);
    if (countOn(colony, day) < peopleNeeded) since = null;
    else since ??= day;
  }
  holdUntil(today);
  return {
    people: countOn(colony, colony.day),
    peopleNeeded,
    heldDays: reachedOn !== null ? daysNeeded : since === null ? 0 : today - since,
    daysNeeded,
    reachedOn,
  };
}

/** Dit quand le compte commence, quand il retombe et quand il est tenu. */
export function announceMilestone(before: Colony, after: Colony, emit: EventSink['emit']): void {
  const [old, now] = [milestoneOf(before), milestoneOf(after)];
  if (old.reachedOn !== null) return;
  const { day } = after;
  if (now.reachedOn !== null) emit({ type: 'milestoneMoved', change: 'reached', day });
  else if (old.people < old.peopleNeeded && now.people >= now.peopleNeeded) emit({ type: 'milestoneMoved', change: 'started', day });
  else if (old.people >= old.peopleNeeded && now.people < now.peopleNeeded) emit({ type: 'milestoneMoved', change: 'lost', day });
}

function arrivalDay(person: Person): number {
  return person.arrivedOn ?? firstDayOfYear(person.bornYear);
}

/** Le jour de sa mort ou de son départ. */
function lastDay(person: Person): number | null {
  return person.leftOn ?? person.diedOn;
}

/** Un mort sans date ne compte pas : une ancienne partie ne l’a pas notée. */
function countOn(colony: Colony, day: number): number {
  return colony.people.filter(
    (person) => arrivalDay(person) <= day && (person.alive || (lastDay(person) ?? 0) > day)
  ).length;
}
