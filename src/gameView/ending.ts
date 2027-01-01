import { yearOf } from '../game/clock';
import { livingPeople, type Colony, type HealthCause, type Person, type Sex } from '../game/colony';
import { STARTING_PEOPLE } from '../game/balance';
import { deathCause } from '../game/systems/needs';
import { CAUSE_LABELS, ofPeople } from './peopleLabels';
import { seasonAndYear } from './seasonLabels';

export type Ending = { title: string; lines: string[] };

type Cause = HealthCause | 'age';

const TITLES: Record<Cause, string> = {
  hunger: 'La faim a vidé le camp',
  thirst: 'L’eau a manqué',
  cold: 'Le froid a gagné',
  heat: 'La chaleur a gagné',
  fever: 'La fièvre a vidé le camp',
  stomach: 'La nourriture gâtée a vidé le camp',
  languor: 'La langueur a vidé le camp',
  age: 'La lignée s’éteint',
};

const COUNTS = ['', 'Un', 'Deux', 'Trois', 'Quatre', 'Cinq', 'Six', 'Sept', 'Huit', 'Neuf', 'Dix'];

/** Le récit d’une partie finie : combien de temps, qui est né, qui est mort, qui reste. */
export function ending(colony: Colony): Ending | null {
  if (colony.outcome === 'playing') return null;
  const dead = colony.people
    .filter((person) => !person.alive && person.leftOn === null)
    .sort((left, right) => (left.diedOn ?? 0) - (right.diedOn ?? 0));
  const last = dead.at(-1);
  const cause = last ? deathCause(last) : null;
  return {
    title: cause ? TITLES[cause] : 'Le camp s’éteint',
    lines: [
      `${durationLine(colony)} ${birthsLine(colony)}`,
      ...siblingsLine(colony),
      ...deathLines(dead),
      ...departedLine(colony),
      lastLine(livingPeople(colony)[0]),
    ],
  };
}

function durationLine(colony: Colony): string {
  const founders = colony.people.filter((person) => STARTING_PEOPLE.some(({ id }) => id === person.id));
  const years = yearOf(colony.day) - 1;
  const span = years === 0 ? `${colony.day} jour${colony.day > 1 ? 's' : ''}` : `${years} an${years > 1 ? 's' : ''}`;
  return `Le camp ${ofPeople(founders)} a duré ${span}.`;
}

function birthsLine(colony: Colony): string {
  const born = bornInCamp(colony);
  if (born.length === 0) return 'Aucun enfant n’y est né.';
  const names = listed(born.map(({ name }) => name));
  if (born.length === 1) return `Un enfant y est né : ${names}.`;
  return `${COUNTS[born.length] ?? born.length} enfants y sont nés : ${names}.`;
}

/** Sans nouveau venu, les enfants du premier couple n’ont personne à épouser : le joueur doit le comprendre. */
function siblingsLine(colony: Colony): string[] {
  const born = bornInCamp(colony);
  const [mother, father] = STARTING_PEOPLE;
  const allSiblings = born.every(({ parents }) => parents?.mother === mother.id && parents.father === father.id);
  const grown = born.filter(({ age }) => age === 'adult' || age === 'elder');
  if (!allSiblings || grown.length < 2) return [];
  const sisters = grown.filter(({ sex }) => sex === 'woman').length;
  const brothers = grown.length - sisters;
  const kin = [brothers > 0 ? `frère${brothers > 1 ? 's' : ''}` : '', sisters > 0 ? `sœur${sisters > 1 ? 's' : ''}` : '']
    .filter(Boolean)
    .join(' et ');
  return [`${capitalised(kin)}, ${brothers > 0 ? 'ils' : 'elles'} n’ont pas eu d’enfant à leur tour.`];
}

function deathLines(dead: readonly Person[]): string[] {
  const byCause = new Map<Cause | null, Person[]>();
  for (const person of dead) {
    const cause = deathCause(person);
    byCause.set(cause, [...(byCause.get(cause) ?? []), person]);
  }
  return [...byCause].map(([cause, people]) => {
    const agreement = `Mort${people.every(({ sex }) => sex === 'woman') ? 'e' : ''}${people.length > 1 ? 's' : ''}`;
    const reason = cause ? `de ${CAUSE_LABELS[cause]}` : 'sans cause connue';
    return `${agreement} ${reason} : ${people.map(nameAndDate).join(', ')}.`;
  });
}

function departedLine(colony: Colony): string[] {
  const gone = colony.people.filter(({ leftOn }) => leftOn !== null);
  if (gone.length === 0) return [];
  const agreement = `Parti${gone.every(({ sex }) => sex === 'woman') ? 'e' : ''}${gone.length > 1 ? 's' : ''}`;
  return [`${agreement} : ${gone.map(nameAndDate).join(', ')}.`];
}

function nameAndDate({ name, diedOn, leftOn }: Person): string {
  const day = leftOn ?? diedOn;
  return day === null ? name : `${name} (${seasonAndYear(day).toLowerCase()})`;
}

function lastLine(survivor: Person | undefined): string {
  if (!survivor) return 'Personne ne reste pour garder le feu.';
  const { name, sex, age } = survivor;
  const alone: Record<Sex, string> = { woman: 'reste seule', man: 'reste seul' };
  if (age === 'child') {
    return `${name} ${alone[sex]}, encore enfant. Des gens de passage l’emmènent avec une braise du foyer.`;
  }
  return `${name} ${alone[sex]}. ${sex === 'woman' ? 'Elle' : 'Il'} prend une braise du foyer et part chercher d’autres gens.`;
}

function bornInCamp(colony: Colony): Person[] {
  return colony.people.filter((person) => person.parents !== null);
}

function listed(names: readonly string[]): string {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} et ${names.at(-1)}`;
}

function capitalised(text: string): string {
  return text[0]!.toUpperCase() + text.slice(1);
}
