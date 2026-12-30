import type { Colony } from '../colony';
import { STRUCTURE_DEFS } from '../model/structures';

/** Vrai tant que le sac attend. Un champ, même en chantier, l’a pris ; l’annuler le rend. */
export function hasSeeds(colony: Colony): boolean {
  return colony.seedsOn !== null && !colony.structures.some(({ kind }) => STRUCTURE_DEFS[kind]?.constructible?.sows);
}
