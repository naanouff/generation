import { yearOf } from '../clock';
import type { Colony } from '../colony';

/** Ce que la vallée a perdu et repris en une année. Le bois mort et les plantes d’une saison ne comptent pas. */
export type ValleyYear = {
  readonly treesFelled: number;
  readonly treesSprouted: number;
  readonly treesDied: number;
  readonly gameKilled: number;
  readonly gameReturned: number;
};

export const EMPTY_VALLEY_YEAR: ValleyYear = {
  treesFelled: 0,
  treesSprouted: 0,
  treesDied: 0,
  gameKilled: 0,
  gameReturned: 0,
};

export function valleyYear(colony: Pick<Colony, 'valley'>, year: number): ValleyYear {
  return colony.valley[year] ?? EMPTY_VALLEY_YEAR;
}

/** Ajoute au compte de l’année en cours. */
export function countInValley(colony: Colony, what: keyof ValleyYear, count = 1): Colony {
  if (count === 0) return colony;
  const year = yearOf(colony.day);
  const counted = valleyYear(colony, year);
  return { ...colony, valley: { ...colony.valley, [year]: { ...counted, [what]: counted[what] + count } } };
}
