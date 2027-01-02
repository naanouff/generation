import { BALANCE } from '../balance';
import type { Season } from '../clock';
import type { Job } from './inhabitants';
import type { KnowledgeId } from './knowledge';
import { FOOD_IDS, HIDE_IDS, type ResourceAmounts, type ResourceId } from './resources';

export type WorldPoint = { x: number; z: number };
export type StructureState = 'plot' | 'site' | 'standing';

export interface ConstructibleContract {
  readonly cost: Partial<ResourceAmounts>;
  /** Des rations de n’importe quel aliment, mangées par le chantier. */
  readonly rations?: number;
  readonly buildPoints: number;
  readonly maxCount: number | null;
  readonly footprintRadius: number;
  /** Le savoir sans lequel personne ne sait le bâtir. */
  readonly knowledge?: KnowledgeId;
  /** Le savoir qui l’offre : il se dresse seul près de ce point, et ne se bâtit pas. Sans `yaw`, il regarde le camp. */
  readonly gift?: { readonly from: KnowledgeId; readonly near: WorldPoint; readonly yaw?: number };
  /** Il naît d’un choix du joueur : il ne se bâtit pas. */
  readonly fromChoice?: true;
  /** Un ouvrage aux pieds dans l’eau : à quelle distance du milieu de la rivière il se tient. */
  readonly inWater?: { readonly from: number; readonly to: number };
  /** Une terre ouverte : le chantier abat les plantes dessous, et on y marche. */
  readonly clearsGround?: true;
  /** L’ouvrage qu’il recouvre : sa place est la sienne, le joueur n’en choisit pas. */
  readonly on?: string;
  /** L’ouvrage qui doit être debout avant lui. */
  readonly after?: string;
  /** Prend le sac de graines. */
  readonly sows?: true;
  /** Les saisons où il peut commencer. */
  readonly seasons?: readonly Season[];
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
  /** Conserve jusqu’à `rations` rations prises dans `from`, dans cet ordre, sans en perdre. */
  readonly preserve?: { readonly from: readonly ResourceId[]; readonly into: ResourceId; readonly rations: number };
}

export interface WorkshopContract {
  readonly job: Job;
  readonly workerSlots: number | null;
  readonly requiresStanding: boolean;
  /** Le savoir qui ouvre un poste sans ouvrage. */
  readonly knowledge?: KnowledgeId;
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
  campfire: {
    kind: 'campfire',
    constructible: {
      cost: { wood: BALANCE.fireWood, stone: BALANCE.fireStone },
      buildPoints: BALANCE.firePoints,
      maxCount: 1,
      footprintRadius: 0.9,
    },
    heatSource: {
      radiusM: BALANCE.fireWarmthRadiusM,
      heatNearC: BALANCE.fireWarmthNearC,
      heatFarC: BALANCE.fireWarmthFarC,
      fuelResource: 'wood',
      dailyFuelBySeason: {
        lateSummer: BALANCE.fireWoodSummer,
        autumn: BALANCE.fireWoodAutumn,
        winter: BALANCE.fireWoodWinter,
        spring: BALANCE.fireWoodSpring,
      },
      nightOnlySeasons: ['lateSummer'],
    },
  },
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
  /** On s’y serre le temps d’un grand froid. Le reste de l’année, chacun dort dans sa hutte. */
  common_hut: {
    kind: 'common_hut',
    constructible: {
      cost: {},
      buildPoints: 0,
      maxCount: 1,
      footprintRadius: 3.5,
      fromChoice: true,
    },
    housing: {
      capacity: 0,
      heatBonusC: BALANCE.hutWarmthC,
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
        preserve: { from: ['fish', 'meat', 'fruit', 'vegetable'], into: 'dried', rations: BALANCE.dryerBatch },
      },
    },
  },
  hide_frame: {
    kind: 'hide_frame',
    constructible: {
      cost: {},
      buildPoints: 0,
      maxCount: 1,
      footprintRadius: 1.2,
      gift: { from: 'hides', near: { x: -4, z: -6.5 } },
    },
    workshop: {
      job: 'scraping',
      workerSlots: null,
      requiresStanding: true,
      recipe: {
        inputs: { hide: BALANCE.hidesScrapedPerDay },
        outputs: { scrapedHide: BALANCE.hidesScrapedPerDay },
      },
    },
  },
  sewing_shelter: {
    kind: 'sewing_shelter',
    constructible: {
      cost: { wood: BALANCE.sewingShelterWood },
      buildPoints: BALANCE.sewingShelterPoints,
      maxCount: 1,
      footprintRadius: 1.4,
      knowledge: 'hides',
    },
    workshop: {
      job: 'sewing',
      workerSlots: null,
      requiresStanding: true,
      recipe: {
        inputs: { scrapedHide: BALANCE.hidesPerOutfit * BALANCE.outfitsSewnPerDay },
        outputs: { outfit: BALANCE.outfitsSewnPerDay },
      },
    },
  },
  fishing_stand: {
    kind: 'fishing_stand',
    constructible: {
      cost: {},
      buildPoints: 0,
      maxCount: 1,
      footprintRadius: 1.1,
      inWater: { from: 1.2, to: 1.8 },
      gift: { from: 'fishing', near: { x: -9.3, z: 13.2 }, yaw: 0.18 },
    },
    // On pêche sur la rive, au poste ; l’ouvrage range les cannes et dit qui pêche.
    workshop: { job: 'fishing', workerSlots: null, requiresStanding: false, knowledge: 'fishing' },
  },
  // On y polit les haches. Le gain passe par le savoir : personne n’y travaille.
  polisher: {
    kind: 'polisher',
    constructible: {
      cost: {},
      buildPoints: 0,
      maxCount: 1,
      footprintRadius: 0.8,
      gift: { from: 'polishedStone', near: { x: 4, z: -5 } },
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
      acceptedResources: ['wood', 'stone', ...FOOD_IDS],
      capacity: BALANCE.warehouseCapacity,
      spoilFactor: BALANCE.warehouseSpoilFactor,
    },
  },
  well: {
    kind: 'well',
    constructible: {
      cost: { wood: BALANCE.wellWood, stone: BALANCE.wellStone },
      buildPoints: BALANCE.wellPoints,
      maxCount: null,
      footprintRadius: 1.1,
    },
    workshop: {
      job: 'water',
      workerSlots: null,
      requiresStanding: true,
      recipe: { outputs: { water: BALANCE.wellWater } },
    },
    storage: {
      acceptedResources: ['water'],
      capacity: BALANCE.wellCapacity,
      spoilFactor: 1,
    },
  },
  cleared_land: {
    kind: 'cleared_land',
    constructible: {
      cost: {},
      buildPoints: BALANCE.clearedLandPoints,
      maxCount: 1,
      footprintRadius: BALANCE.clearedLandRadius,
      knowledge: 'polishedStone',
      clearsGround: true,
    },
  },
  sown_field: {
    kind: 'sown_field',
    constructible: {
      cost: {},
      buildPoints: BALANCE.sowingPoints,
      maxCount: 1,
      footprintRadius: BALANCE.clearedLandRadius,
      knowledge: 'polishedStone',
      on: 'cleared_land',
      sows: true,
      seasons: ['spring', 'autumn'],
    },
  },
  granary: {
    kind: 'granary',
    constructible: {
      cost: { wood: BALANCE.granaryWood, stone: BALANCE.granaryStone },
      rations: BALANCE.granaryRations,
      buildPoints: BALANCE.granaryPoints,
      maxCount: 1,
      footprintRadius: 2,
      knowledge: 'polishedStone',
      after: 'sown_field',
    },
    storage: {
      acceptedResources: FOOD_IDS,
      capacity: BALANCE.granaryCapacity,
      spoilFactor: BALANCE.warehouseSpoilFactor,
    },
  },
  gathering_post: workshopPost('gathering_post', 'gathering'),
  hunting_post: workshopPost('hunting_post', 'hunting'),
  fishing_post: workshopPost('fishing_post', 'fishing', 'fishing'),
  wood_post: workshopPost('wood_post', 'wood'),
  stone_post: workshopPost('stone_post', 'stone'),
  water_post: workshopPost('water_post', 'water'),
  drying_post: workshopPost('drying_post', 'drying'),
  scraping_post: workshopPost('scraping_post', 'scraping'),
  sewing_post: workshopPost('sewing_post', 'sewing'),
  care_post: workshopPost('care_post', 'care'),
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
      acceptedResources: FOOD_IDS,
      capacity: BALANCE.foodCacheCapacity,
      spoilFactor: 1,
    },
  },
  water_jar: {
    kind: 'water_jar',
    storage: {
      acceptedResources: ['water'],
      capacity: BALANCE.waterJarCapacity,
      spoilFactor: 1,
    },
  },
  hide_pile: {
    kind: 'hide_pile',
    storage: {
      acceptedResources: HIDE_IDS,
      capacity: BALANCE.hidePileCapacity,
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

function workshopPost(kind: string, job: Job, knowledge?: KnowledgeId): StructureArchetype {
  return {
    kind,
    workshop: {
      job,
      workerSlots: null,
      requiresStanding: false,
      ...(knowledge && { knowledge }),
    },
  };
}
