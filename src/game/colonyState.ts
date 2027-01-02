import { perColony } from './kernel/perColony';
import type { Colony, ConstructionSite } from './colony';
import { createCampStructures, type StructureInstance } from './model/campPreset';
import {
  isHousingArchetype,
  isStorageArchetype,
  isWorkshopArchetype,
  structureDef,
} from './model/structures';
import { COMMON_HUT, isHuddled } from './systems/lowFire';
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
  const order = colony.structures
    .map((structure, index) => ({ structure, index, storage: standingStorage(structure) }))
    .filter((entry) => entry.storage && entry.storage.acceptedResources.includes(resource))
    .sort((left, right) => {
      const spoil = (left.storage?.spoilFactor ?? 1) - (right.storage?.spoilFactor ?? 1);
      if (spoil !== 0) return spoil;
      return left.index - right.index;
    });
  const next = [...colony.structures];
  for (const entry of order) {
    if (remaining <= 1e-12) break;
    const structure = next[entry.index]!;
    const storage = entry.storage!;
    const stored = { ...emptyStored(structure), ...(structure.stored ?? {}) };
    const space = storage.capacity === null ? remaining : Math.max(0, storage.capacity - storedTotal(stored));
    const added = Math.min(remaining, space);
    if (added <= 0) continue;
    remaining -= added;
    next[entry.index] = { ...structure, stored: { ...stored, [resource]: (stored[resource] ?? 0) + added } };
  }
  return { ...colony, structures: next };
}

export function storageSpaceOf(colony: Colony, resource: ResourceId): number {
  let space = 0;
  for (const structure of colony.structures) {
    const storage = standingStorage(structure);
    if (!storage || !storage.acceptedResources.includes(resource)) continue;
    if (storage.capacity === null) return Number.POSITIVE_INFINITY;
    const stored = { ...emptyStored(structure), ...(structure.stored ?? {}) };
    space += Math.max(0, storage.capacity - storedTotal(stored));
  }
  return space;
}

export function storageCapacityOf(colony: Colony, resource: ResourceId): number {
  let capacity = 0;
  for (const structure of colony.structures) {
    const storage = standingStorage(structure);
    if (!storage || !storage.acceptedResources.includes(resource)) continue;
    if (storage.capacity === null) return Number.POSITIVE_INFINITY;
    capacity += storage.capacity;
  }
  return capacity;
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
  return colony.structures.find(
    (structure) => structure.state === 'standing' && structureDef(structure.kind)?.heatSource
  );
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
  let structures = colony.structures.map((structure) => {
    if (structure.kind !== 'hut') return structure;
    const index = huts.findIndex((hut) => hut.id === structure.id);
    const standing = index >= 0 && index < count;
    return {
      ...structure,
      state: standing ? 'standing' : structure.state === 'site' ? 'site' : structure.state,
      buildPoints: standing ? undefined : structure.buildPoints,
    } satisfies StructureInstance;
  });
  for (let index = huts.length; index < count; index += 1) {
    structures = [
      ...structures,
      {
        id: `hut:${index}`,
        kind: 'hut',
        position: { x: 1.4 + index, z: 4.4 },
        yaw: 0,
        state: 'standing',
      },
    ];
  }
  if (count < huts.length) {
    structures = structures.filter((structure) => {
      if (structure.kind !== 'hut') return true;
      const index = Number(structure.id.slice(4));
      return Number.isNaN(index) || index < count;
    });
  }
  return { ...colony, structures };
}

export function withDryerBuilt(colony: Colony, built = true): Colony {
  const dryer = colony.structures.find((structure) => structure.kind === 'dryer');
  if (!built) {
    return {
      ...colony,
      structures: colony.structures.filter((structure) => structure.kind !== 'dryer'),
    };
  }
  if (dryer) {
    return replaceStructure(colony, { ...dryer, state: 'standing', buildPoints: undefined });
  }
  return {
    ...colony,
    structures: [
      ...colony.structures,
      {
        id: 'dryer',
        kind: 'dryer',
        position: { x: -2.2, z: 6.1 },
        yaw: 0,
        state: 'standing',
      },
    ],
  };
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
    (structure) => structure.kind === kind && structure.state === 'site'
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
  return homesByPerson(colony).get(personId) ?? null;
}

/** Chacun prend la première place libre, dans l’ordre du camp. */
const homesByPerson = perColony((colony): ReadonlyMap<string, StructureInstance> => {
  const homes = standingHousing(colony);
  const shared = isHuddled(colony) ? homes.find(({ kind }) => kind === COMMON_HUT) : undefined;
  if (shared) return new Map(colony.people.map(({ id }) => [id, shared]));
  const assigned = new Map<string, StructureInstance>();
  const places = homes.flatMap((home) => Array.from({ length: structureDef(home.kind)?.housing?.capacity ?? 0 }, () => home));
  colony.people.filter(({ alive }) => alive).forEach(({ id }, index) => {
    const home = places[index];
    if (home) assigned.set(id, home);
  });
  return assigned;
});

export function housingPlacesOf(colony: Colony): number {
  return standingHousing(colony).reduce(
    (sum, home) => sum + (structureDef(home.kind)?.housing?.capacity ?? 0),
    0
  );
}

export function standingHousing(colony: Colony): StructureInstance[] {
  const homes = standingStructures(colony).filter((structure) => {
    const def = structureDef(structure.kind);
    return def ? isHousingArchetype(def) : false;
  });
  // La grande hutte passe après : les huttes gardent leur numéro.
  return [...homes.filter(({ kind }) => kind !== COMMON_HUT), ...homes.filter(({ kind }) => kind === COMMON_HUT)];
}

export function unlockedWorkshopJobs(colony: Colony): string[] {
  const jobs: string[] = [];
  for (const structure of standingStructures(colony)) {
    const def = structureDef(structure.kind);
    if (!def || !isWorkshopArchetype(def)) continue;
    const { requiresStanding, knowledge } = def.workshop;
    const open = requiresStanding || (knowledge !== undefined && colony.knowledge.opened[knowledge] !== undefined);
    if (!open) continue;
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
