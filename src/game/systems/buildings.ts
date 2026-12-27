import { BALANCE } from '../balance';
import {
  activeConstructionSite,
  replaceStructure,
  standingCount,
  stocksOf,
  takeStock,
  type Colony,
  type Job,
} from '../colony';
import {
  housingPlacesOf,
  unlockedWorkshopJobs,
} from '../colonyState';
import type { PartialColonyModifiers } from '../kernel/modifiers';
import type { ResourceId } from '../model/resources';
import {
  isConstructibleArchetype,
  registerStructureDef,
  resetStructureDefs,
  STRUCTURE_DEFS,
  structureDef,
  type StructureArchetype,
} from '../model/structures';

export type BuildingDef = {
  kind: string;
  wood: number;
  points: number;
  maxCount: number;
  housingPlaces: number;
  unlocksJobs: readonly Job[];
};

export let BUILDING_DEFS: Record<string, BuildingDef> = buildingDefsFromCatalog();

export function registerBuildingDef(def: BuildingDef): void {
  registerStructureDef(archetypeFromBuilding(def));
  BUILDING_DEFS = { ...BUILDING_DEFS, [def.kind]: def };
}

export function resetBuildingDefs(): void {
  resetStructureDefs();
  BUILDING_DEFS = buildingDefsFromCatalog();
}

export function buildingDef(kind: string): BuildingDef | undefined {
  return BUILDING_DEFS[kind];
}

export function contributeBuildingModifiers(colony: Colony): PartialColonyModifiers {
  return {
    housingPlaces: housingPlacesOf(colony),
    unlockedJobs: unlockedWorkshopJobs(colony) as Job[],
  };
}

export function canStartConstruction(colony: Colony, kind: string): boolean {
  const def = structureDef(kind);
  if (!def || !isConstructibleArchetype(def) || colony.outcome !== 'playing') return false;
  if (activeConstructionSite(colony)) return false;
  if (standingCount(colony, kind) >= def.constructible.maxCount) return false;
  return canAfford(colony, def.constructible.cost);
}

export function startConstruction(colony: Colony, kind: string): Colony {
  if (!canStartConstruction(colony, kind)) return colony;
  const def = structureDef(kind)!;
  const paid = payCost(colony, def.constructible!.cost);
  const plot = paid.structures.find((structure) => structure.kind === kind && structure.state === 'plot');
  if (plot) {
    return replaceStructure(paid, { ...plot, state: 'site', buildPoints: 0 });
  }
  return {
    ...paid,
    structures: [
      ...paid.structures,
      {
        id: `site:${kind}`,
        kind,
        position: { x: 0, z: 0 },
        state: 'site',
        buildPoints: 0,
      },
    ],
  };
}

export function advanceConstruction(colony: Colony, dayFraction = 1, yieldSum = 0): Colony {
  const site = colony.structures.find((structure) => structure.state === 'site');
  if (!site || dayFraction <= 0) return colony;
  const def = structureDef(site.kind);
  const required = def?.constructible?.buildPoints ?? 0;
  const points = (site.buildPoints ?? 0) + yieldSum * BALANCE.buildPointPerYield * dayFraction;
  if (points + 1e-9 < required) {
    return replaceStructure(colony, { ...site, buildPoints: points });
  }
  return replaceStructure(colony, { ...site, state: 'standing', buildPoints: undefined });
}

function canAfford(colony: Colony, cost: Partial<Record<ResourceId, number>>): boolean {
  const stocks = stocksOf(colony);
  return (Object.entries(cost) as Array<[ResourceId, number]>).every(
    ([resource, amount]) => stocks[resource] + 1e-9 >= amount
  );
}

function payCost(colony: Colony, cost: Partial<Record<ResourceId, number>>): Colony {
  let next = colony;
  for (const [resource, amount] of Object.entries(cost) as Array<[ResourceId, number]>) {
    next = takeStock(next, resource, amount);
  }
  return next;
}

function buildingDefsFromCatalog(): Record<string, BuildingDef> {
  const defs: Record<string, BuildingDef> = {};
  for (const def of Object.values(STRUCTURE_DEFS)) {
    if (!def.constructible) continue;
    defs[def.kind] = buildingFromArchetype(def);
  }
  return defs;
}

function buildingFromArchetype(def: StructureArchetype): BuildingDef {
  return {
    kind: def.kind,
    wood: def.constructible?.cost.wood ?? 0,
    points: def.constructible?.buildPoints ?? 0,
    maxCount: def.constructible?.maxCount ?? 0,
    housingPlaces: def.housing?.capacity ?? 0,
    unlocksJobs: def.workshop?.requiresStanding ? [def.workshop.job] : [],
  };
}

function archetypeFromBuilding(def: BuildingDef): StructureArchetype {
  return {
    kind: def.kind,
    constructible: {
      cost: { wood: def.wood },
      buildPoints: def.points,
      maxCount: def.maxCount,
    },
    housing: def.housingPlaces > 0 ? { capacity: def.housingPlaces, heatBonusC: BALANCE.hutWarmthC } : undefined,
    workshop:
      def.unlocksJobs[0] !== undefined
        ? { job: def.unlocksJobs[0], workerSlots: null, requiresStanding: true }
        : undefined,
  };
}
