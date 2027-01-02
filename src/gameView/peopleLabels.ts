import { BALANCE } from '../game/balance';
import { yearOf } from '../game/clock';
import type { AgeClass, HealthCause, Person, Sex } from '../game/colony';
import type { DomainEvent } from '../game/kernel/events';
import { isWearingThin, OUTFIT_MATERIALS, outfitDaysLeft, type Outfit } from '../game/model/clothing';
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
  fever: 'fièvre',
  stomach: 'mal de ventre',
  languor: 'langueur',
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
  const { name, outfit } = people.find((person) => person.id === id)!;
  return `${name} porte une tenue de peau${outfit && outfit.wornDays > 0 ? ' déjà portée' : ''}`;
}

export function outfitThinLine(people: readonly Person[], id: string): string {
  const { name } = people.find((person) => person.id === id)!;
  return `La tenue ${ofName(name)} est presque usée, elle tient encore ${dayCount(BALANCE.outfitThinDays)}. Il en faut une autre`;
}

export function outfitWornOutLine(people: readonly Person[], id: string): string {
  return `La tenue ${ofName(people.find((person) => person.id === id)!.name)} est usée, elle ne se porte plus`;
}

export function outfitReturnedLine(people: readonly Person[], id: string): string {
  return `La tenue ${ofName(people.find((person) => person.id === id)!.name)} revient au tas de peaux`;
}

/** Les lignes de la fiche : la chaleur, puis ce qu’il reste à porter. */
export function outfitLines(outfit: Outfit | null): string[] {
  if (!outfit) return [];
  const left = outfitDaysLeft(outfit);
  const time = isWearingThin(outfit) ? `Presque usée : encore ${dayCount(left)}` : `Tient encore ${dayCount(left)}`;
  return [`Porte une tenue de peau : ${OUTFIT_MATERIALS[outfit.material].warmthC} °C de plus au froid`, time];
}

function dayCount(days: number): string {
  return `${days} jour${days > 1 ? 's' : ''}`;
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

function nameWithFate({ name, alive, sex, leftOn }: Person): string {
  if (alive) return name;
  if (leftOn !== null) return `${name} (${sex === 'woman' ? 'partie' : 'parti'})`;
  return `${name} (${sex === 'woman' ? 'morte' : 'mort'})`;
}

/** « d’Awa », « de Tor ». */
function ofName(name: string): string {
  return /^[AEIOUYÉÈ]/.test(name) ? `d’${name}` : `de ${name}`;
}
