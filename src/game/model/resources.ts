import { BALANCE } from '../balance';

export type ResourceId = 'fresh' | 'dried' | 'wood' | 'stone';
export type ResourceCategory = 'food' | 'material';

export type ResourceAmounts = {
  fresh: number;
  dried: number;
  wood: number;
  stone: number;
};

export type Stocks = ResourceAmounts;

export type ResourceDef = {
  readonly id: ResourceId;
  readonly category: ResourceCategory;
  readonly rationValue: number;
  readonly spoilRatePerDay: number;
  readonly mealPriority: number | null;
};

export const RESOURCE_DEFS: Record<ResourceId, ResourceDef> = {
  fresh: {
    id: 'fresh',
    category: 'food',
    rationValue: 1,
    spoilRatePerDay: BALANCE.freshSpoilRate,
    mealPriority: 1,
  },
  dried: {
    id: 'dried',
    category: 'food',
    rationValue: 1,
    spoilRatePerDay: 0,
    mealPriority: 2,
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
};

export const RESOURCE_IDS: readonly ResourceId[] = ['fresh', 'dried', 'wood', 'stone'];

export function emptyStocks(): Stocks {
  return { fresh: 0, dried: 0, wood: 0, stone: 0 };
}
