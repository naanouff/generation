import type { Colony, ConstructionSite } from './colony';
import { createCampStructures, type StructureInstance } from './model/campPreset';
import {
  isHousingArchetype,
  isStorageArchetype,
  isWorkshopArchetype,
  structureDef,
} from './model/structures';
import { emptyStocks, RESOURCE_IDS, type ResourceId, type Stocks } from './model/resources';

export function stocksOf(colony: Colony): Stocks {
  const stocks = emptyStocks();
  for (const structure of colony.structures) {
    if (structure.state !== 'standing' || !structure.stored) continue;
    const def = structureDef(structure.kind);
    if (!def || !isStorageArchetype(def)) continue;
    for (const resource of def.storage.acceptedResources) {
      stocks[resource] += structure.stored[resource] ?? 0;
    }
  }
  return stocks;
}

export function addStock(colony: Colony, resource: ResourceId, amount: number): Colony {
  if (amount <= 0) return colony;
  let remaining = amount;
  const structures = colony.structures.map((structure) => {
    if (remaining <= 1e-12) return structure;
    const storage = standingStorage(structure);
    if (!storage || !storage.acceptedResources.includes(resource)) return structure;
    const stored = { ...emptyStored(structure), ...(structure.stored ?? {}) };
    const space = storage.capacity === null ? remaining : Math.max(0, storage.capacity - storedTotal(stored));
    const added = Math.min(remaining, space);
    if (added <= 0) return structure;
    remaining -= added;
    return { ...structure, stored: { ...stored, [resource]: (stored[resource] ?? 0) + added } };
  });
  return { ...colony, structures };
}

export function takeStock(colony: Colony, resource: ResourceId, amount: number): Colony {
  if (amount <= 0) return colony;
  let remaining = amount;
  const structures = colony.structures.map((structure) => {
    if (remaining <= 1e-12) return structure;
    const storage = standingStorage(structure);
    if (!storage || !storage.acceptedResources.includes(resource)) return structure;
    const stored = { ...emptyStored(structure), ...(structure.stored ?? {}) };
    const taken = Math.min(remaining, stored[resource] ?? 0);
    if (taken <= 0) return structure;
    remaining -= taken;
    return { ...structure, stored: { ...stored, [resource]: (stored[resource] ?? 0) - taken } };
  });
  return { ...colony, structures };
}

export function standingStructures(colony: Colony, kind?: string): StructureInstance[] {
  return colony.structures.filter(
    (structure) => structure.state === 'standing' && (kind === undefined || structure.kind === kind)
  );
}

export function standingCount(colony: Colony, kind: string): number {
  return standingStructures(colony, kind).length;
}

export function structureById(colony: Colony, id: string): StructureInstance | undefined {
  return colony.structures.find((structure) => structure.id === id);
}

export function activeConstructionSite(colony: Colony): ConstructionSite | null {
  const site = colony.structures.find((structure) => structure.state === 'site');
  if (!site) return null;
  const def = structureDef(site.kind);
  return {
    kind: site.kind,
    points: site.buildPoints ?? 0,
    required: def?.constructible?.buildPoints ?? 0,
  };
}

export function fireOf(colony: Colony): StructureInstance | undefined {
  return colony.structures.find((structure) => structureDef(structure.kind)?.heatSource);
}

export function fireLitOf(colony: Colony): boolean {
  return fireOf(colony)?.lit === true;
}

export function replaceStructure(colony: Colony, next: StructureInstance): Colony {
  return {
    ...colony,
    structures: colony.structures.map((structure) => (structure.id === next.id ? next : structure)),
  };
}

export function withStocks(colony: Colony, stocks: Partial<Stocks>): Colony {
  let next: Colony = {
    ...colony,
    structures: colony.structures.map((structure) => {
      const storage = standingStorage(structure);
      if (!storage) return structure;
      const stored = clearedStored(structure);
      return { ...structure, stored };
    }),
  };
  for (const resource of RESOURCE_IDS) {
    const amount = stocks[resource];
    if (amount !== undefined) next = addStock(next, resource, amount);
  }
  return next;
}

export function withStandingHuts(colony: Colony, count: number): Colony {
  const huts = colony.structures.filter((structure) => structure.kind === 'hut');
  return {
    ...colony,
    structures: colony.structures.map((structure) => {
      if (structure.kind !== 'hut') return structure;
      const index = huts.findIndex((hut) => hut.id === structure.id);
      const standing = index >= 0 && index < count;
      return {
        ...structure,
        state: standing ? 'standing' : structure.state === 'site' ? 'site' : 'plot',
        buildPoints: standing ? undefined : structure.buildPoints,
      };
    }),
  };
}

export function withDryerBuilt(colony: Colony, built = true): Colony {
  const dryer = structureById(colony, 'dryer');
  if (!dryer) return colony;
  return replaceStructure(colony, {
    ...dryer,
    state: built ? 'standing' : 'plot',
    buildPoints: undefined,
  });
}

export function withFireLit(colony: Colony, lit: boolean): Colony {
  const fire = fireOf(colony);
  if (!fire) return colony;
  return replaceStructure(colony, { ...fire, lit });
}

export function withConstructionSite(
  colony: Colony,
  kind: string,
  points: number
): Colony {
  const existing = colony.structures.find(
    (structure) => structure.kind === kind && (structure.state === 'plot' || structure.state === 'site')
  );
  if (existing) {
    return replaceStructure(colony, { ...existing, state: 'site', buildPoints: points });
  }
  return {
    ...colony,
    structures: [
      ...colony.structures,
      {
        id: `site:${kind}`,
        kind,
        position: { x: 0, z: 0 },
        state: 'site',
        buildPoints: points,
      },
    ],
  };
}

export function homeAssignmentOf(colony: Colony, personId: string): StructureInstance | null {
  const homes = standingHousing(colony);
  let remaining = homes.map((home) => structureDef(home.kind)?.housing?.capacity ?? 0);
  for (const person of colony.people) {
    if (!person.alive) continue;
    const homeIndex = remaining.findIndex((places) => places > 0);
    if (person.id === personId) {
      return homeIndex >= 0 ? homes[homeIndex]! : null;
    }
    if (homeIndex >= 0) remaining[homeIndex]! -= 1;
  }
  return null;
}

export function housingPlacesOf(colony: Colony): number {
  return standingHousing(colony).reduce(
    (sum, home) => sum + (structureDef(home.kind)?.housing?.capacity ?? 0),
    0
  );
}

export function standingHousing(colony: Colony): StructureInstance[] {
  return standingStructures(colony).filter((structure) => {
    const def = structureDef(structure.kind);
    return def ? isHousingArchetype(def) : false;
  });
}

export function unlockedWorkshopJobs(colony: Colony): string[] {
  const jobs: string[] = [];
  for (const structure of standingStructures(colony)) {
    const def = structureDef(structure.kind);
    if (!def || !isWorkshopArchetype(def) || !def.workshop.requiresStanding) continue;
    if (!jobs.includes(def.workshop.job)) jobs.push(def.workshop.job);
  }
  return jobs;
}

export function createInitialStructures(): StructureInstance[] {
  return createCampStructures();
}

function standingStorage(structure: StructureInstance) {
  if (structure.state !== 'standing') return null;
  const def = structureDef(structure.kind);
  return def && isStorageArchetype(def) ? def.storage : null;
}

function emptyStored(structure: StructureInstance): Stocks {
  const def = structureDef(structure.kind);
  const stored = emptyStocks();
  if (!def || !isStorageArchetype(def)) return { ...stored, ...(structure.stored ?? {}) };
  for (const resource of def.storage.acceptedResources) stored[resource] = structure.stored?.[resource] ?? 0;
  return stored;
}

function clearedStored(structure: StructureInstance): Stocks {
  const def = structureDef(structure.kind);
  const stored = emptyStocks();
  if (!def || !isStorageArchetype(def)) return stored;
  for (const resource of def.storage.acceptedResources) stored[resource] = 0;
  return stored;
}

function storedTotal(stored: Stocks): number {
  return RESOURCE_IDS.reduce((sum, resource) => sum + stored[resource], 0);
}
