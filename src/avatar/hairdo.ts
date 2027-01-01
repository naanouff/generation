import type { Person } from '../game/colony';
import { rollFor } from '../game/rng';
import { CAST } from './avatar';

export type Haircut = 'cheveux-queue' | 'cheveux-bataille';
export type Beard = 'barbe-courte';

/** La coiffure d’une personne. Sans coupe, on voit le crâne rasé. `stubble` : la barbe de trois jours, de 0 à 1. */
export type Hairdo = { readonly cut: Haircut | null; readonly beard: Beard | null; readonly stubble: number };

export const SHAVED: Hairdo = { cut: null, beard: null, stubble: 0 };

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
/** En attendant de la choisir au studio : la coupe la plus courante. */
export const USUAL_HAIRDOS: Readonly<Record<Person['sex'], Hairdo>> = {
  woman: { cut: CUTS.woman[0]![0], beard: null, stubble: 0 },
  man: { cut: CUTS.man[0]![0], beard: null, stubble: 0 },
};
const BEARDED = 0.4;
const STUBBLED = 0.25;

/** Tirée de la graine, la même toute la partie. Awa et Tor ont leurs cheveux sur leur propre corps. */
export function hairdoOf({ id, sex }: Pick<Person, 'id' | 'sex'>, seed: number): Hairdo {
  if (CAST.has(id)) return SHAVED;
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
