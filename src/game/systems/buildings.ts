import { BALANCE } from '../balance';
import { seasonForDay } from '../clock';
import {
  addStock,
  replaceStructure,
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
import type { StructureInstance } from '../model/campPreset';
import { FOOD_IDS, rationsIn, type ResourceAmounts, type ResourceId } from '../model/resources';
import {
  isConstructibleArchetype,
  registerStructureDef,
  resetStructureDefs,
  STRUCTURE_DEFS,
  structureDef,
  type StructureArchetype,
} from '../model/structures';
import { clearPlants, pullStumps } from './clearing';
import { knows } from './knowledge';
import { takeRations } from './needs';
import { groundWork, placementTerrain, validateStructurePlacement } from './placement';
import { hasSeeds } from './seeds';

export type BuildingDef = {
  kind: string;
  wood: number;
  points: number;
  maxCount: number | null;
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

/** Ce qui empêche d’ouvrir un chantier, la première raison à lever d’abord. */
export type ConstructionObstacle = 'closed' | 'knowledge' | 'built' | 'land' | 'field' | 'seeds' | 'season' | 'cost';

export function constructionObstacle(colony: Colony, kind: string): ConstructionObstacle | null {
  const def = structureDef(kind);
  if (!def || !isConstructibleArchetype(def) || colony.outcome !== 'playing') return 'closed';
  const { cost, rations = 0, maxCount, knowledge, gift, fromChoice, on, after, sows, seasons } = def.constructible;
  if (gift || fromChoice) return 'closed';
  if (knowledge && !knows(colony, knowledge)) return 'knowledge';
  if (maxCount !== null && colony.structures.filter((structure) => structure.kind === kind).length >= maxCount) return 'built';
  if (on && !groundWork(colony, on)) return 'land';
  if (after && !groundWork(colony, after)) return 'field';
  if (sows && !hasSeeds(colony)) return 'seeds';
  if (seasons && !seasons.includes(seasonForDay(colony.day))) return 'season';
  return canAfford(colony, cost) && rationsIn(stocksOf(colony)) + 1e-9 >= rations ? null : 'cost';
}

export function canStartConstruction(colony: Colony, kind: string): boolean {
  return constructionObstacle(colony, kind) === null;
}

export function startConstruction(
  colony: Colony,
  kind: string,
  chosen?: { x: number; z: number; yaw: number }
): Colony {
  if (!canStartConstruction(colony, kind)) return colony;
  const { on, rations } = structureDef(kind)!.constructible!;
  const pose = on ? groundWork(colony, on) : chosen;
  if (!pose) return colony;
  const check = validateStructurePlacement(colony, placementTerrain(), kind, pose);
  if (!check.ok) return colony;
  const def = structureDef(kind)!;
  const supplied = takeRations(colony, rations ?? 0);
  const paid = payCost(supplied, def.constructible!.cost);
  const issued = issueStructureId(paid, kind);
  return {
    ...issued.colony,
    structures: [
      ...issued.colony.structures,
      {
        id: issued.id,
        kind,
        position: { x: pose.x, z: pose.z },
        yaw: pose.yaw,
        state: 'site',
        buildPoints: 0,
        ...(rations && { fed: foodTaken(colony, supplied) }),
      },
    ],
  };
}

function foodTaken(before: Colony, after: Colony): Partial<ResourceAmounts> {
  const [had, has] = [stocksOf(before), stocksOf(after)];
  return Object.fromEntries(FOOD_IDS.filter((id) => had[id] > has[id]).map((id) => [id, had[id] - has[id]]));
}

export function cancelConstruction(colony: Colony, siteId?: string): Colony {
  if (colony.outcome !== 'playing') return colony;
  const site = siteId
    ? colony.structures.find((structure) => structure.id === siteId && structure.state === 'site')
    : colony.structures.find((structure) => structure.state === 'site');
  if (!site) return colony;
  const def = structureDef(site.kind);
  if (!def?.constructible) return colony;
  let next: Colony = {
    ...colony,
    structures: colony.structures.filter((structure) => structure.id !== site.id),
  };
  for (const [resource, amount] of Object.entries(siteRefund(site)) as Array<[ResourceId, number]>) {
    next = addStock(next, resource, amount);
  }
  return next;
}

/** Ce qu’un chantier annulé rend au camp. Le surplus d’un stock plein se perd : le journal le dit. */
export function siteRefund(site: StructureInstance): Partial<Record<ResourceId, number>> {
  const contract = structureDef(site.kind)?.constructible;
  if (!contract) return {};
  const refund: Partial<Record<ResourceId, number>> = { ...contract.cost };
  // Le chantier mange à mesure qu’il avance : le reste revient au camp.
  const uneaten = 1 - (site.buildPoints ?? 0) / contract.buildPoints;
  for (const [resource, amount] of Object.entries(site.fed ?? {}) as Array<[ResourceId, number]>) {
    refund[resource] = (refund[resource] ?? 0) + amount * uneaten;
  }
  return refund;
}

export function issueStructureId(
  colony: Colony,
  kind: string
): { id: string; colony: Colony } {
  const prefix = `${kind}:`;
  let issued = colony.structureSerials[kind] ?? -1;
  for (const structure of colony.structures) {
    if (structure.kind !== kind) continue;
    if (structure.id === kind) {
      issued = Math.max(issued, 0);
      continue;
    }
    if (!structure.id.startsWith(prefix)) continue;
    const serial = Number(structure.id.slice(prefix.length));
    if (Number.isInteger(serial)) issued = Math.max(issued, serial);
  }
  const next = issued + 1;
  return {
    id: `${kind}:${next}`,
    colony: {
      ...colony,
      structureSerials: { ...colony.structureSerials, [kind]: next },
    },
  };
}

export function advanceConstruction(colony: Colony, dayFraction = 1, yieldSum = 0): Colony {
  const site = colony.structures.find((structure) => structure.state === 'site');
  if (!site || dayFraction <= 0) return colony;
  const def = structureDef(site.kind);
  const required = def?.constructible?.buildPoints ?? 0;
  const before = site.buildPoints ?? 0;
  const points = before + yieldSum * BALANCE.buildPointPerYield * dayFraction;
  const cleared = def?.constructible?.clearsGround ? clearPlants(colony, site, before, points, required) : colony;
  const ground = def?.constructible?.sows && points > 0 ? pullStumps(cleared) : cleared;
  if (points + 1e-9 < required) {
    return replaceStructure(ground, { ...site, buildPoints: points });
  }
  const { fed: _eaten, ...built } = site;
  return replaceStructure(ground, {
    ...built,
    state: 'standing',
    buildPoints: undefined,
    ...(def?.heatSource ? { lit: true } : {}),
    ...(def?.constructible?.sows ? { sownOn: colony.day } : {}),
  });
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
      footprintRadius: 1.5,
    },
    housing: def.housingPlaces > 0 ? { capacity: def.housingPlaces, heatBonusC: BALANCE.hutWarmthC } : undefined,
    workshop:
      def.unlocksJobs[0] !== undefined
        ? { job: def.unlocksJobs[0], workerSlots: null, requiresStanding: true }
        : undefined,
  };
}
