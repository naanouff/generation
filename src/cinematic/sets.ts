import type { SetProp } from './sequence';
import { COMBE } from './sets/combe';
import { FOREST_DUSK } from './sets/forestDusk';
import { HUT_INTERIOR } from './sets/hutInterior';
import type { CinematicSet } from './sets/kit';
import { MOUNTAIN_CAMP } from './sets/mountainCamp';
import { OVERLOOK } from './sets/overlook';
import { PATH } from './sets/path';
import { RIVERBANK } from './sets/riverbank';
import { TORRENT_SLOPE } from './sets/torrentSlope';

export type { CinematicSet } from './sets/kit';

export const CINEMATIC_SETS: Readonly<Record<string, CinematicSet>> = Object.fromEntries(
  [COMBE, MOUNTAIN_CAMP, HUT_INTERIOR, TORRENT_SLOPE, FOREST_DUSK, PATH, OVERLOOK, RIVERBANK].map((set) => [set.name, set])
);

export function cinematicSet(name: string): CinematicSet | null {
  return CINEMATIC_SETS[name] ?? null;
}

/** La hauteur du sol d’un îlot ; la vallée a la sienne. */
export function setGroundAt(set: CinematicSet, x: number, z: number): number | null {
  return set.island ? set.island.height(x, z) : null;
}

/** Où un acteur pose les pieds : le sol, ou ce qui passe au-dessus. */
export function setFootingAt(set: CinematicSet, x: number, z: number): number | null {
  return set.footing ? set.footing(x, z) : setGroundAt(set, x, z);
}

/** Les modèles d’un décor : ceux que la séquence a recomposés, sinon ceux d’origine. */
export function setProps(sets: Readonly<Record<string, readonly SetProp[]>>, name: string): readonly SetProp[] {
  return sets[name] ?? cinematicSet(name)?.island?.props ?? [];
}
