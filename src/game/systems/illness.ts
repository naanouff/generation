import { BALANCE } from '../balance';
import { yearOf } from '../clock';
import { assignedCount, livingPeople, livingWorkers, type Colony, type Person } from '../colony';
import type { DomainEvent } from '../kernel/events';
import type { PartialColonyModifiers } from '../kernel/modifiers';
import type { IllnessKind } from '../model/illness';
import { rollFor } from '../rng';
import { dietOf } from './diet';
import { isExhausted } from './fatigue';
import { hurt } from './needs';

type Emit = (event: DomainEvent) => void;

export function sickPeople(colony: Colony): Person[] {
  return livingPeople(colony).filter(({ illness }) => illness !== null);
}

/** Le métier Soin s’ouvre au premier malade, et le reste. */
export function contributeIllnessModifiers(colony: Colony): PartialColonyModifiers {
  const known = colony.people.some(({ illness, recoveredOn }) => illness || recoveredOn !== null);
  return known ? { unlockedJobs: ['care'] } : {};
}

/** Ceux qu’on soigne aujourd’hui : chacun en soigne trois, les plus faibles d’abord. */
export function tendedPeople(colony: Colony): Person[] {
  const carers = livingWorkers(colony).filter(({ job }) => job === 'care').length;
  return sickPeople(colony)
    .sort((left, right) => left.health - right.health)
    .slice(0, carers * BALANCE.carePatients);
}

/** Le soin se compte à l’heure : le poste tenu à minuit ne suffit pas. */
export function careFromWork(colony: Colony, workDays: number): Colony {
  if (workDays <= 0) return colony;
  const tended = new Set(tendedPeople(colony).map(({ id }) => id));
  if (tended.size === 0) return colony;
  return withPeople(colony, (person) =>
    person.illness && tended.has(person.id)
      ? { ...person, illness: { ...person.illness, care: Math.min(1, person.illness.care + workDays) } }
      : person
  );
}

/** La nuit d’un malade : il perd de la santé, et guérit au bout de ses jours. Une journée de soin en vaut deux, et coûte moitié moins. */
export function runIllness(colony: Colony, emit: Emit = () => undefined): Colony {
  const recovered: Person[] = [];
  const next = withPeople(colony, (person) => {
    if (!person.alive || !person.illness) return person;
    const { kind, daysLeft, care } = person.illness;
    const loss = BALANCE.illnessHealthLoss * (1 - care * BALANCE.careHealthShare);
    const weakened = hurt(person, { [kind]: loss }, colony.day);
    const left = daysLeft - 1 - care;
    if (!weakened.alive || left > 1e-6) return { ...weakened, illness: { ...person.illness, daysLeft: left, care: 0 } };
    recovered.push(person);
    emit({ type: 'personRecovered', personId: person.id, day: colony.day });
    return { ...weakened, illness: null, recoveredOn: colony.day };
  });
  return recovered.reduce((current, { illness }) => backToPost(current, illness!.post), next);
}

export type IllnessRisk = { kind: IllnessKind; chance: number };

/** `spoiledRations` : ce que la réserve a perdu cette nuit, par habitant. */
export function illnessRisks(colony: Colony, person: Person, spoiledRations: number): IllnessRisk[] {
  const resting = person.recoveredOn !== null && colony.day - person.recoveredOn < BALANCE.illnessRespiteDays;
  if (yearOf(colony.day) < BALANCE.illnessFirstYear || !person.alive || person.illness || resting) return [];
  const fever =
    (person.cold >= BALANCE.feverColdLevel ? BALANCE.feverColdChance : 0) + (isExhausted(person) ? BALANCE.feverTiredChance : 0);
  return [
    { kind: 'fever', chance: fever },
    { kind: 'stomach', chance: spoiledRations >= BALANCE.stomachSpoiledRations ? BALANCE.stomachChance : 0 },
    { kind: 'languor', chance: dietOf(colony) === 'single' ? BALANCE.languorChance : 0 },
  ];
}

export function fallIll(colony: Colony, spoiledRations: number, emit: Emit): Colony {
  return withPeople(colony, (person) => {
    const caught = illnessRisks(colony, person, spoiledRations).find(
      ({ kind, chance }) => chance > 0 && rollFor(colony.seed, `${kind}:${colony.day}:${person.id}`) < chance
    );
    if (!caught) return person;
    emit({ type: 'personFellIll', personId: person.id, illness: caught.kind, day: colony.day });
    return { ...person, illness: { kind: caught.kind, daysLeft: BALANCE.illnessDays, care: 0, post: null } };
  });
}

/** Note le poste d’un nouveau malade si personne n’a pu le reprendre. */
export function keepPosts(before: Colony, after: Colony): Colony {
  const lost = { ...before.assignments };
  for (const job of Object.keys(lost) as Array<keyof typeof lost>) lost[job] -= after.assignments[job];
  return withPeople(after, (person) => {
    const previous = before.people.find(({ id }) => id === person.id);
    if (!person.alive || !person.illness || !previous?.job || previous.illness || lost[previous.job] <= 0) return person;
    lost[previous.job] -= 1;
    return { ...person, illness: { ...person.illness, post: previous.job } };
  });
}

function backToPost(colony: Colony, post: Person['job']): Colony {
  if (!post || assignedCount(colony) >= livingWorkers(colony).length) return colony;
  return { ...colony, assignments: { ...colony.assignments, [post]: colony.assignments[post] + 1 } };
}

function withPeople(colony: Colony, change: (person: Person) => Person): Colony {
  return { ...colony, people: colony.people.map(change) };
}
