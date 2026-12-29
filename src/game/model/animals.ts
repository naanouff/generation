import type { WorldPoint } from './structures';

export type AnimalKind = 'rabbit' | 'duck' | 'deer' | 'boar';

export type AnimalDef = {
  readonly kind: AnimalKind;
  readonly label: string;
  /** Unités de viande que donne une prise. */
  readonly meat: number;
  /** Peaux gardées d’une prise. Un oiseau n’en donne pas. */
  readonly hides: number;
  /** Journées de chasse d’un adulte pour arriver à portée de tir. */
  readonly trackDays: number;
  /** Chances que le tir touche ; sinon la bête fuit. */
  readonly hitChance: number;
  /** Jours avant qu’une autre bête reprenne la place. */
  readonly returnDays: number;
  readonly roamRadius: number;
  /** Mètres parcourus en une heure de jeu quand la bête flâne. */
  readonly strollPerHour: number;
};

export const ANIMAL_DEFS: Record<AnimalKind, AnimalDef> = {
  rabbit: {
    kind: 'rabbit',
    label: 'Lièvre',
    meat: 1,
    hides: 1,
    trackDays: 0.35,
    hitChance: 0.7,
    returnDays: 3,
    roamRadius: 2.6,
    strollPerHour: 0.9,
  },
  duck: {
    kind: 'duck',
    label: 'Canard',
    meat: 1,
    hides: 0,
    trackDays: 0.4,
    hitChance: 0.6,
    returnDays: 4,
    roamRadius: 2.2,
    strollPerHour: 0.6,
  },
  deer: {
    kind: 'deer',
    label: 'Biche',
    meat: 4,
    hides: 1,
    trackDays: 1.2,
    hitChance: 0.75,
    returnDays: 8,
    roamRadius: 4,
    strollPerHour: 1.2,
  },
  boar: {
    kind: 'boar',
    label: 'Sanglier',
    meat: 6,
    hides: 1,
    trackDays: 1.8,
    hitChance: 0.8,
    returnDays: 12,
    roamRadius: 3.4,
    strollPerHour: 0.9,
  },
};

export type AnimalInstance = {
  readonly id: string;
  readonly kind: AnimalKind;
  readonly home: WorldPoint;
  /** Nombre de fuites : change les haltes de la bête, et l’écarte du choix suivant. */
  readonly escapes: number;
  /** Dernière prise, ou null tant que la bête est dans la vallée. */
  readonly downed: { readonly x: number; readonly z: number; readonly day: number; readonly hour: number } | null;
};

const CAMP_BANK_GAME: ReadonlyArray<readonly [AnimalKind, number, number]> = [
  ['rabbit', 3, 15.5],
  ['rabbit', -1, -12.5],
  ['rabbit', -5, -18],
  ['rabbit', 6.5, -20.5],
  ['deer', 3, 21.5],
  ['deer', -2, -23.5],
  ['deer', 9, 20.5],
  ['boar', 12, -22],
  ['boar', 14, 21.5],
  // Au bord de l’eau : tantôt sur la berge, tantôt sur la rivière.
  ['duck', -8.6, 8],
  ['duck', -9.2, 11.5],
  ['duck', -10.6, -13],
];

export function createValleyAnimals(): AnimalInstance[] {
  return CAMP_BANK_GAME.map(([kind, x, z], index) => ({
    id: `animal:${kind}:${index}`,
    kind,
    home: { x, z },
    escapes: 0,
    downed: null,
  }));
}
