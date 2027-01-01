import type { Person } from '../game/colony';
import { rollFor } from '../game/rng';
import { CAST, type Tint } from './avatar';
import type { Haircut, Hairdo } from './hairdo';
import { PLAIN_SHAPE, type Shape } from './shape';

const build = (shape: Partial<Shape>): Shape => ({ ...PLAIN_SHAPE, ...shape });

/**
 * Les carrures des habitants, chacune avec son visage. Le jeu garde un maillage par carrure et par tenue portée :
 * une courte liste se partage entre tous, là où une forme par personne remplirait la mémoire.
 */
export const BUILDS: readonly Shape[] = [
  PLAIN_SHAPE,
  build({ build: -1, shoulders: -0.6, cheeks: -1, chin: 0.6 }),
  build({ build: 1, belly: 1, cheeks: 1, jaw: 0.5, nose: 0.5 }),
  build({ shoulders: 1, build: 0.5, jaw: 1, chin: 0.5 }),
  build({ hips: 1, build: 0.3, cheeks: 0.7, chin: -0.6 }),
  build({ build: -0.6, belly: 0.7, nose: 1, jaw: -0.6 }),
  build({ build: 0.8, shoulders: 0.8, hips: -0.5, nose: 0.7, jaw: 0.6 }),
  build({ build: -0.9, shoulders: 0.7, chin: 1, jaw: -0.5 }),
  build({ build: 0.6, hips: 1, belly: 0.5, shoulders: -0.5, cheeks: 1, jaw: -0.7 }),
  build({ belly: -0.6, shoulders: 0.4, nose: -0.8, chin: -1, cheeks: 0.4 }),
];

type Kin = Pick<Person, 'id' | 'parents'>;

/** La carrure d’une personne. Une fois sur deux, elle tient de sa mère ou de son père. */
export function buildOf(person: Kin, people: readonly Kin[], seed: number): Shape {
  const cast = CAST.get(person.id);
  if (cast) return cast.shape;
  const roll = (what: string): number => rollFor(seed, `${person.id}:build:${what}`);
  const like = roll('like');
  const id = like < 0.25 ? person.parents?.mother : like < 0.5 ? person.parents?.father : undefined;
  const parent = people.find((one) => one.id === id);
  return parent ? buildOf(parent, people, seed) : BUILDS[Math.floor(roll('own') * BUILDS.length)]!;
}

/**
 * Ce qui multiplie l’ocre peint des tenues : peau naturelle, claire, tannée, rougie, fumée, brune, grise, miel.
 * Le bleu ne passe jamais devant : il bleuirait la fourrure blanche des cols.
 */
const HIDES: readonly Tint[] = [
  [1, 1, 1],
  [1.3, 1.5, 1.5],
  [0.62, 0.62, 0.62],
  [0.85, 0.52, 0.5],
  [0.44, 0.5, 0.5],
  [0.4, 0.33, 0.3],
  [0.75, 0.95, 0.95],
  [1.2, 1.2, 1.1],
];
const NATURAL: Tint = [1, 1, 1];

/** La teinte des tenues d’une personne, la même toute la partie. Awa et Tor gardent celles que l’auteur a peintes. */
export function hideOf({ id }: Pick<Person, 'id'>, seed: number): Tint {
  if (CAST.has(id)) return NATURAL;
  const [r, g, b] = HIDES[Math.floor(rollFor(seed, `${id}:hide`) * HIDES.length)]!;
  const light = 0.85 + 0.3 * rollFor(seed, `${id}:hide:light`);
  return [r * light, g * light, b * light];
}

/** Chaque coupe et sa part. */
const CUTS: Readonly<Record<Person['sex'], readonly (readonly [Haircut | null, number])[]>> = {
  woman: [
    ['cheveux-queue', 0.65],
    ['cheveux-bataille', 0.35],
  ],
  man: [
    ['cheveux-bataille', 0.5],
    ['cheveux-queue', 0.25],
    [null, 0.25],
  ],
};
const BEARDED = 0.4;
const STUBBLED = 0.25;

/** La coiffure d’une personne, la même toute la partie. Celle d’un personnage de la distribution est sur sa fiche. */
export function hairdoOf({ id, sex }: Pick<Person, 'id' | 'sex'>, seed: number): Hairdo {
  const cast = CAST.get(id);
  if (cast) return cast.hairdo;
  const cut = pick(CUTS[sex], rollFor(seed, `${id}:hair`));
  if (sex === 'woman') return { cut, beard: null, stubble: 0 };
  const chin = rollFor(seed, `${id}:beard`);
  if (chin < BEARDED) return { cut, beard: 'barbe-courte', stubble: 0 };
  return { cut, beard: null, stubble: chin < BEARDED + STUBBLED ? 0.5 + 0.5 * rollFor(seed, `${id}:stubble`) : 0 };
}

function pick<T>(shares: readonly (readonly [T, number])[], roll: number): T {
  let left = roll;
  for (const [choice, share] of shares) if ((left -= share) < 0) return choice;
  return shares[shares.length - 1]![0];
}
