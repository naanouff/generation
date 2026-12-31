import type { SetProp } from './sequence';
import { COMBE } from './sets/combe';
import { FOREST_DUSK } from './sets/forestDusk';
import { HUT_INTERIOR } from './sets/hutInterior';
import type { CinematicSet } from './sets/kit';
import { MOUNTAIN_CAMP } from './sets/mountainCamp';
import { PATH } from './sets/path';
import { TORRENT_SLOPE } from './sets/torrentSlope';

export type { CinematicSet } from './sets/kit';

export const CINEMATIC_SETS: Readonly<Record<string, CinematicSet>> = Object.fromEntries(
  [COMBE, MOUNTAIN_CAMP, HUT_INTERIOR, TORRENT_SLOPE, FOREST_DUSK, PATH].map((set) => [set.name, set])
);

export function cinematicSet(name: string): CinematicSet | null {
  return CINEMATIC_SETS[name] ?? null;
}

/** La hauteur du sol d’un îlot, en coordonnées du monde ; la vallée a la sienne. */
export function setGroundAt(set: CinematicSet, x: number, z: number): number | null {
  return set.island ? set.island.height(x - set.origin.x, z - set.origin.z) : null;
}

/** Où un acteur pose les pieds : le sol, ou ce qui passe au-dessus. */
export function setFootingAt(set: CinematicSet, x: number, z: number): number | null {
  return set.footing ? set.footing(x - set.origin.x, z - set.origin.z) : setGroundAt(set, x, z);
}

/** Les modèles d’un décor : ceux que la séquence a recomposés, sinon ceux d’origine. */
export function setProps(sets: Readonly<Record<string, readonly SetProp[]>>, name: string): readonly SetProp[] {
  return sets[name] ?? cinematicSet(name)?.island?.props ?? [];
}
