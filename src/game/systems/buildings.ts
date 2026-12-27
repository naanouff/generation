import { BALANCE } from '../balance';
import type { Colony, Job } from '../colony';
import type { PartialColonyModifiers } from '../kernel/modifiers';

export type BuildingDef = {
  kind: string;
  wood: number;
  points: number;
  maxCount: number;
  housingPlaces: number;
  unlocksJobs: readonly Job[];
  countOf: (colony: Colony) => number;
  complete: (colony: Colony) => Colony;
};

const BASE_BUILDING_DEFS: Record<string, BuildingDef> = {
  hut: {
    kind: 'hut',
    wood: BALANCE.hutWood,
    points: BALANCE.hutPoints,
    maxCount: BALANCE.maxHuts,
    housingPlaces: BALANCE.hutPlaces,
    unlocksJobs: [],
    countOf: (colony) => colony.hutCount,
    complete: (colony) => ({ ...colony, hutCount: colony.hutCount + 1, site: null }),
  },
  dryer: {
    kind: 'dryer',
    wood: BALANCE.dryerWood,
    points: BALANCE.dryerPoints,
    maxCount: 1,
    housingPlaces: 0,
    unlocksJobs: ['drying'],
    countOf: (colony) => (colony.dryerBuilt ? 1 : 0),
    complete: (colony) => ({ ...colony, dryerBuilt: true, site: null }),
  },
};

export let BUILDING_DEFS: Record<string, BuildingDef> = { ...BASE_BUILDING_DEFS };

export function registerBuildingDef(def: BuildingDef): void {
  BUILDING_DEFS = { ...BUILDING_DEFS, [def.kind]: def };
}

export function resetBuildingDefs(): void {
  BUILDING_DEFS = { ...BASE_BUILDING_DEFS };
}

export function buildingDef(kind: string): BuildingDef | undefined {
  return BUILDING_DEFS[kind];
}

export function contributeBuildingModifiers(colony: Colony): PartialColonyModifiers {
  const unlockedJobs = new Set<Job>();
  let housingPlaces = 0;
  for (const def of Object.values(BUILDING_DEFS)) {
    const count = def.countOf(colony);
    housingPlaces += count * def.housingPlaces;
    if (count > 0) {
      for (const job of def.unlocksJobs) unlockedJobs.add(job);
    }
  }
  return { housingPlaces, unlockedJobs };
}

export function canStartConstruction(colony: Colony, kind: string): boolean {
  const def = buildingDef(kind);
  if (!def || colony.outcome !== 'playing' || colony.site) return false;
  if (def.countOf(colony) >= def.maxCount) return false;
  return colony.stocks.wood >= def.wood;
}

export function startConstruction(colony: Colony, kind: string): Colony {
  if (!canStartConstruction(colony, kind)) return colony;
  const def = buildingDef(kind)!;
  return {
    ...colony,
    stocks: { ...colony.stocks, wood: colony.stocks.wood - def.wood },
    site: { kind, points: 0, required: def.points },
  };
}

export function advanceConstruction(colony: Colony, dayFraction = 1, yieldSum = 0): Colony {
  if (!colony.site || dayFraction <= 0) return colony;
  const points = colony.site.points + yieldSum * BALANCE.buildPointPerYield * dayFraction;
  if (points + 1e-9 < colony.site.required) {
    return { ...colony, site: { ...colony.site, points } };
  }
  const def = buildingDef(colony.site.kind);
  if (!def) return { ...colony, site: null };
  return def.complete(colony);
}
