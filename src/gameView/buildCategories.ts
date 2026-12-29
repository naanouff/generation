import { isWorkshopArchetype, type StructureArchetype } from '../game/model/structures';

export type BuildCategory = 'housing' | 'workshop' | 'storage';

export const BUILD_CATEGORIES: ReadonlyArray<{ id: BuildCategory; label: string }> = [
  { id: 'housing', label: 'Logements' },
  { id: 'workshop', label: 'Ateliers' },
  { id: 'storage', label: 'Stockages' },
];

/** Le puits garde aussi de l’eau, mais on y travaille : c’est un atelier. Le feu se range avec le logis. */
export function buildCategoryOf(def: StructureArchetype): BuildCategory {
  if (isWorkshopArchetype(def)) return 'workshop';
  return def.housing || def.heatSource ? 'housing' : 'storage';
}
