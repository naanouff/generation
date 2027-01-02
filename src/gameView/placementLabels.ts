import type { ConstructionObstacle } from '../game/systems/buildings';
import type { PlacementResult } from '../game/systems/placement';

/** Pourquoi un emplacement est refusé. */
export const PLACEMENT_LABELS: Record<string, string> = {
  bank: 'hors de la rive du camp',
  river: 'trop près de la rivière',
  slope: 'pente trop forte',
  overlap: 'chevauche une construction',
  post: 'on travaille ici',
  node: 'chevauche un gisement',
  rock: 'un rocher gêne',
  far: 'trop loin du camp',
  door: 'entrée inaccessible',
  land: 'il faut la terre défrichée',
};

/** Ce qui empêche d’ouvrir un chantier, où qu’on le pose. */
export const OBSTACLE_LABELS: Record<ConstructionObstacle, string> = {
  closed: 'ne se bâtit pas',
  knowledge: 'il manque un savoir',
  built: 'déjà en place',
  land: 'il faut une terre défrichée',
  field: 'il faut un champ semé',
  seeds: 'il faut un sac de graines',
  season: 'on sème au printemps ou en automne',
  cost: 'réserves insuffisantes',
};

/** Un emplacement essayé, et la raison à dire s’il est refusé. */
export function draftCheck(check: PlacementResult): { valid: boolean; refusal?: string } {
  return check.ok ? { valid: true } : { valid: false, refusal: PLACEMENT_LABELS[check.reason] };
}
