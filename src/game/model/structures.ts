import { BALANCE } from '../balance';
import type { Season } from '../clock';
import type { Job } from './inhabitants';
import type { ResourceAmounts, ResourceId } from './resources';

export type WorldPoint = { x: number; z: number };
export type StructureState = 'plot' | 'site' | 'standing';

export interface ConstructibleContract {
  readonly cost: Partial<ResourceAmounts>;
  readonly buildPoints: number;
  readonly maxCount: number | null;
  readonly footprintRadius: number;
}

export interface HousingContract {
  readonly capacity: number;
  readonly heatBonusC: number;
}

export interface HeatSourceContract {
  readonly radiusM: number;
  readonly heatNearC: number;
  readonly heatFarC: number;
  readonly fuelResource: ResourceId;
  readonly dailyFuelBySeason: Record<Season, number>;
  readonly nightOnlySeasons: readonly Season[];
}

export interface WorkshopRecipe {
  readonly inputs?: Partial<ResourceAmounts>;
  readonly outputs?: Partial<ResourceAmounts>;
}

export interface WorkshopContract {
  readonly job: Job;
  readonly workerSlots: number | null;
  readonly requiresStanding: boolean;
  readonly recipe?: WorkshopRecipe;
}

export interface StorageContract {
  readonly acceptedResources: readonly ResourceId[];
  readonly capacity: number | null;
  readonly spoilFactor: number;
}

export interface StructureArchetype {
  readonly kind: string;
  readonly constructible?: ConstructibleContract;
  readonly housing?: HousingContract;
  readonly heatSource?: HeatSourceContract;
  readonly workshop?: WorkshopContract;
  readonly storage?: StorageContract;
}

export interface HousingArchetype extends StructureArchetype {
  readonly housing: HousingContract;
}

export interface HeatSourceArchetype extends StructureArchetype {
  readonly heatSource: HeatSourceContract;
}

export interface WorkshopArchetype extends StructureArchetype {
  readonly workshop: WorkshopContract;
}

export interface StorageArchetype extends StructureArchetype {
  readonly storage: StorageContract;
}

export interface ConstructibleArchetype extends StructureArchetype {
  readonly constructible: ConstructibleContract;
}

const BASE_STRUCTURE_DEFS: Record<string, StructureArchetype> = {
  hut: {
    kind: 'hut',
    constructible: {
      cost: { wood: BALANCE.hutWood },
      buildPoints: BALANCE.hutPoints,
      maxCount: null,
      footprintRadius: 2.3,
    },
    housing: {
      capacity: BALANCE.hutPlaces,
      heatBonusC: BALANCE.hutWarmthC,
    },
  },
  campfire: {
    kind: 'campfire',
    heatSource: {
      radiusM: BALANCE.fireWarmthRadiusM,
      heatNearC: BALANCE.fireWarmthNearC,
      heatFarC: BALANCE.fireWarmthFarC,
      fuelResource: 'wood',
      dailyFuelBySeason: {
        lateSummer: BALANCE.fireWoodSummer,
        autumn: BALANCE.fireWoodAutumn,
        winter: BALANCE.fireWoodWinter,
        spring: BALANCE.fireWoodWinter,
      },
      nightOnlySeasons: ['lateSummer'],
    },
  },
  dryer: {
    kind: 'dryer',
    constructible: {
      cost: { wood: BALANCE.dryerWood },
      buildPoints: BALANCE.dryerPoints,
      maxCount: null,
      footprintRadius: 1.6,
    },
    workshop: {
      job: 'drying',
      workerSlots: null,
      requiresStanding: true,
      recipe: {
        inputs: { fresh: BALANCE.dryerBatch },
        outputs: { dried: BALANCE.dryerBatch },
      },
    },
  },
  warehouse: {
    kind: 'warehouse',
    constructible: {
      cost: { wood: BALANCE.warehouseWood, stone: BALANCE.warehouseStone },
      buildPoints: BALANCE.warehousePoints,
      maxCount: null,
      footprintRadius: 2.6,
    },
    storage: {
      acceptedResources: ['wood', 'stone', 'fresh', 'dried'],
      capacity: BALANCE.warehouseCapacity,
      spoilFactor: BALANCE.warehouseSpoilFactor,
    },
  },
  gathering_post: workshopPost('gathering_post', 'gathering'),
  hunting_post: workshopPost('hunting_post', 'hunting'),
  wood_post: workshopPost('wood_post', 'wood'),
  stone_post: workshopPost('stone_post', 'stone'),
  drying_post: workshopPost('drying_post', 'drying'),
  building_post: workshopPost('building_post', 'building'),
  wood_pile: {
    kind: 'wood_pile',
    storage: {
      acceptedResources: ['wood'],
      capacity: BALANCE.woodPileCapacity,
      spoilFactor: 1,
    },
  },
  food_cache: {
    kind: 'food_cache',
    storage: {
      acceptedResources: ['fresh', 'dried'],
      capacity: BALANCE.foodCacheCapacity,
      spoilFactor: 1,
    },
  },
  stone_pile: {
    kind: 'stone_pile',
    storage: {
      acceptedResources: ['stone'],
      capacity: BALANCE.stonePileCapacity,
      spoilFactor: 1,
    },
  },
};

export let STRUCTURE_DEFS: Record<string, StructureArchetype> = { ...BASE_STRUCTURE_DEFS };

export function registerStructureDef(def: StructureArchetype): void {
  STRUCTURE_DEFS = { ...STRUCTURE_DEFS, [def.kind]: def };
}

export function resetStructureDefs(): void {
  STRUCTURE_DEFS = { ...BASE_STRUCTURE_DEFS };
}

export function structureDef(kind: string): StructureArchetype | undefined {
  return STRUCTURE_DEFS[kind];
}

export function isHousingArchetype(def: StructureArchetype): def is HousingArchetype {
  return def.housing !== undefined;
}

export function isHeatSourceArchetype(def: StructureArchetype): def is HeatSourceArchetype {
  return def.heatSource !== undefined;
}

export function isWorkshopArchetype(def: StructureArchetype): def is WorkshopArchetype {
  return def.workshop !== undefined;
}

export function isStorageArchetype(def: StructureArchetype): def is StorageArchetype {
  return def.storage !== undefined;
}

export function isConstructibleArchetype(def: StructureArchetype): def is ConstructibleArchetype {
  return def.constructible !== undefined;
}

function workshopPost(kind: string, job: Job): StructureArchetype {
  return {
    kind,
    workshop: {
      job,
      workerSlots: null,
      requiresStanding: false,
    },
  };
}
