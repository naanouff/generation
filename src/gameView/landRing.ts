import { structureById, type Colony } from '../game/colony';
import { structureDef } from '../game/model/structures';
import type { BuildDraft } from './buildPlacement';
import type { SelectionTarget } from './selection';

/** Le rond de piquets qui borne une terre : pendant qu’on la choisit, pendant qu’on l’ouvre, et quand on la regarde. */
export type LandRing = { x: number; z: number; radius: number; tone: 'free' | 'refused' | 'marked' };

export function landRingOf(
  colony: Colony,
  draft: (BuildDraft & { valid: boolean }) | null,
  selected: SelectionTarget | null
): LandRing | null {
  const drafted = draft && landRadius(draft.kind);
  if (drafted) return { x: draft.x, z: draft.z, radius: drafted, tone: draft.valid ? 'free' : 'refused' };
  const site = colony.structures.find(({ kind, state }) => state === 'site' && landRadius(kind));
  const seen = selected?.kind === 'building' ? structureById(colony, selected.id) : undefined;
  const land = site ?? seen;
  const radius = land && landRadius(land.kind);
  return land && radius ? { ...land.position, radius, tone: 'marked' } : null;
}

/** La terre nue de chaque parcelle : elle gagne du centre vers le bord à mesure du travail. */
export function bareSoilOf(structures: Colony['structures']): Array<{ x: number; z: number; radius: number }> {
  return structures.flatMap(({ kind, state, position, buildPoints = 0 }) => {
    const radius = landRadius(kind);
    if (!radius || state === 'plot') return [];
    const share = state === 'standing' ? 1 : buildPoints / structureDef(kind)!.constructible!.buildPoints;
    const opened = Math.round(radius * Math.sqrt(share) * 4) / 4;
    return opened > 0 ? [{ ...position, radius: opened }] : [];
  });
}

/** Le rayon d’une terre ou du champ qui la couvre, ou 0 pour un ouvrage ordinaire. */
export function landRadius(kind: string): number {
  const contract = structureDef(kind)?.constructible;
  return contract?.clearsGround || contract?.on ? contract.footprintRadius : 0;
}
