import type { AgeClass, HealthCause, Person, Sex } from '../game/colony';
import { childrenOf, foundersBehind } from '../game/systems/lineage';

const AGE_LABELS: Record<Sex, Record<AgeClass, string>> = {
  woman: { child: 'enfant', adolescent: 'adolescente', adult: 'adulte', elder: 'ancienne' },
  man: { child: 'enfant', adolescent: 'adolescent', adult: 'adulte', elder: 'ancien' },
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

/** Les lignes de famille d’une fiche : parents, premiers ancêtres, enfants. */
export function familyLines(people: readonly Person[], person: Person): string[] {
  const lines: string[] = [];
  const parents = parentsLabel(people, person);
  if (parents) lines.push(parents[0]!.toUpperCase() + parents.slice(1));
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
