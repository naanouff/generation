import { BALANCE } from '../game/balance';
import { yearOf } from '../game/clock';
import type { AgeClass, HealthCause, Person, Sex } from '../game/colony';
import type { DomainEvent } from '../game/kernel/events';
import { childrenOf, foundersBehind } from '../game/systems/lineage';

const AGE_LABELS: Record<Sex, Record<AgeClass, string>> = {
  woman: { child: 'enfant', adolescent: 'adolescente', adult: 'adulte', elder: 'ancienne' },
  man: { child: 'enfant', adolescent: 'adolescent', adult: 'adulte', elder: 'ancien' },
};

const GROWTH_LABELS: Record<AgeClass, string> = {
  child: 'grandit',
  adolescent: 'grandit et peut prendre un poste',
  adult: 'atteint l’âge adulte',
  elder: 'vieillit et travaille moins',
};

export const CAUSE_LABELS: Record<HealthCause | 'age', string> = {
  hunger: 'faim',
  thirst: 'soif',
  cold: 'froid',
  heat: 'chaleur',
  age: 'vieillesse',
};

export function ageLabel({ sex, age }: { sex: Sex; age: AgeClass }): string {
  return AGE_LABELS[sex][age];
}

/** « fille d’Awa et de Tor », ou rien si les parents sont inconnus. */
export function parentsLabel(people: readonly Person[], person: Person): string | null {
  const parents = parentsOf(people, person);
  if (parents.length === 0) return null;
  return `${person.sex === 'woman' ? 'fille' : 'fils'} ${ofPeople(parents)}`;
}

/** « Naissance : Runa, fille d’Awa et de Tor ». */
export function clothedLine(people: readonly Person[], id: string): string {
  const { name } = people.find((person) => person.id === id)!;
  return `${name} porte une tenue de peau`;
}

export function birthLine(people: readonly Person[], id: string): string {
  const child = people.find((person) => person.id === id)!;
  return `Naissance : ${child.name}, ${parentsLabel(people, child)}`;
}

/** « Arrivée : Bran, adulte, vient vivre au camp ». */
export function arrivalLine(people: readonly Person[], id: string): string {
  const person = people.find((entry) => entry.id === id)!;
  return `Arrivée : ${person.name}, ${ageLabel(person)}, vient vivre au camp`;
}

export function birthMissedLine(
  people: readonly Person[],
  { parents, lack, rations }: Extract<DomainEvent, { type: 'birthMissed' }>
): string {
  if (lack === 'couple') return 'Pas de naissance : il faut un couple d’adultes sans parenté proche.';
  const names = parents.map((id) => people.find((person) => person.id === id)!.name).join(' et ');
  const reason =
    lack === 'place'
      ? 'il faut une place libre dans une hutte'
      : `il faut ${BALANCE.birthRations} rations en réserve, il y en avait ${Math.floor(rations)}`;
  return `Pas d’enfant pour ${names} : ${reason}.`;
}

export function growthLine(people: readonly Person[], id: string, age: AgeClass): string {
  return `${people.find((person) => person.id === id)!.name} ${GROWTH_LABELS[age]}`;
}

/** Les lignes de famille d’une fiche : parents, premiers ancêtres, enfants. */
export function familyLines(people: readonly Person[], person: Person): string[] {
  const lines: string[] = [];
  const parents = parentsLabel(people, person);
  if (parents) lines.push(parents[0]!.toUpperCase() + parents.slice(1));
  if (person.arrivedOn !== undefined) lines.push(`${person.sex === 'woman' ? 'Arrivée' : 'Arrivé'} d’ailleurs en l’an ${yearOf(person.arrivedOn)}`);
  const founders = foundersBehind(people, person);
  // Un enfant d’Awa et de Tor le dit déjà par ses parents.
  if (founders.some((founder) => !parentsOf(people, person).includes(founder))) {
    lines.push(`Descend ${ofPeople(founders)}`);
  }
  const children = childrenOf(people, person);
  if (children.length > 0) {
    lines.push(`Enfant${children.length > 1 ? 's' : ''} : ${children.map(nameWithFate).join(', ')}`);
  }
  return lines;
}

function parentsOf(people: readonly Person[], { parents }: Person): Person[] {
  return [parents?.mother, parents?.father].flatMap((id) => people.find((person) => person.id === id) ?? []);
}

export function ofPeople(people: readonly Person[]): string {
  return people.map(({ name }) => ofName(name)).join(' et ');
}

function nameWithFate({ name, alive, sex }: Person): string {
  if (alive) return name;
  return `${name} (${sex === 'woman' ? 'morte' : 'mort'})`;
}

/** « d’Awa », « de Tor ». */
function ofName(name: string): string {
  return /^[AEIOUYÉÈ]/.test(name) ? `d’${name}` : `de ${name}`;
}
