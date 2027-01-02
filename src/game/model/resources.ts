import { BALANCE } from '../balance';

export type ResourceCategory = 'food' | 'drink' | 'material';

export type ResourceDef = {
  readonly id: string;
  readonly category: ResourceCategory;
  /** Part de la ration d’un adulte que couvre une unité. */
  readonly rationValue: number;
  readonly spoilRatePerDay: number;
  /** Ordre du repas : ce qui se gâte le plus vite passe d’abord. */
  readonly mealPriority: number | null;
};

const DEFS = {
  fish: {
    id: 'fish',
    category: 'food',
    rationValue: BALANCE.fishRation,
    spoilRatePerDay: BALANCE.fishSpoilRate,
    mealPriority: 1,
  },
  meat: {
    id: 'meat',
    category: 'food',
    rationValue: BALANCE.meatRation,
    spoilRatePerDay: BALANCE.meatSpoilRate,
    mealPriority: 2,
  },
  fruit: {
    id: 'fruit',
    category: 'food',
    rationValue: BALANCE.fruitRation,
    spoilRatePerDay: BALANCE.fruitSpoilRate,
    mealPriority: 3,
  },
  vegetable: {
    id: 'vegetable',
    category: 'food',
    rationValue: BALANCE.vegetableRation,
    spoilRatePerDay: BALANCE.vegetableSpoilRate,
    mealPriority: 4,
  },
  egg: {
    id: 'egg',
    category: 'food',
    rationValue: BALANCE.eggRation,
    spoilRatePerDay: BALANCE.eggSpoilRate,
    mealPriority: 5,
  },
  dried: {
    id: 'dried',
    category: 'food',
    rationValue: BALANCE.driedRation,
    spoilRatePerDay: 0,
    mealPriority: 6,
  },
  wood: {
    id: 'wood',
    category: 'material',
    rationValue: 0,
    spoilRatePerDay: 0,
    mealPriority: null,
  },
  stone: {
    id: 'stone',
    category: 'material',
    rationValue: 0,
    spoilRatePerDay: 0,
    mealPriority: null,
  },
  water: {
    id: 'water',
    category: 'drink',
    rationValue: 0,
    spoilRatePerDay: 0,
    mealPriority: null,
  },
  hide: { id: 'hide', category: 'material', rationValue: 0, spoilRatePerDay: 0, mealPriority: null },
  scrapedHide: { id: 'scrapedHide', category: 'material', rationValue: 0, spoilRatePerDay: 0, mealPriority: null },
  outfit: { id: 'outfit', category: 'material', rationValue: 0, spoilRatePerDay: 0, mealPriority: null },
} as const satisfies Record<string, ResourceDef>;

export type ResourceId = keyof typeof DEFS;
export type ResourceAmounts = Record<ResourceId, number>;
export type Stocks = ResourceAmounts;

export const RESOURCE_DEFS: Record<ResourceId, ResourceDef> = DEFS;
export const RESOURCE_IDS = Object.keys(DEFS) as readonly ResourceId[];

/** Les étapes d’une tenue, de la bête au vêtement. */
export const HIDE_IDS = ['hide', 'scrapedHide', 'outfit'] as const satisfies readonly ResourceId[];

/** Les aliments, dans l’ordre où un repas les prend. */
export const FOOD_IDS: readonly ResourceId[] = RESOURCE_IDS.filter(
  (id) => RESOURCE_DEFS[id].category === 'food'
).sort((left, right) => RESOURCE_DEFS[left].mealPriority! - RESOURCE_DEFS[right].mealPriority!);

/** Ce que vaut la nourriture en rations d’adulte, quel que soit le mélange. */
export function rationsIn(stocks: Stocks): number {
  return FOOD_IDS.reduce((sum, id) => sum + stocks[id] * RESOURCE_DEFS[id].rationValue, 0);
}

export function emptyStocks(): Stocks {
  return Object.fromEntries(RESOURCE_IDS.map((id) => [id, 0])) as Stocks;
}
