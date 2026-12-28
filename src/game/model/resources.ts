import { BALANCE } from '../balance';

export type ResourceCategory = 'food' | 'drink' | 'material';

export type ResourceDef = {
  readonly id: string;
  readonly category: ResourceCategory;
  readonly rationValue: number;
  readonly spoilRatePerDay: number;
  readonly mealPriority: number | null;
};

const DEFS = {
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
  water: {
    id: 'water',
    category: 'drink',
    rationValue: 0,
    spoilRatePerDay: 0,
    mealPriority: null,
  },
} as const satisfies Record<string, ResourceDef>;

export type ResourceId = keyof typeof DEFS;
export type ResourceAmounts = Record<ResourceId, number>;
export type Stocks = ResourceAmounts;

export const RESOURCE_DEFS: Record<ResourceId, ResourceDef> = DEFS;
export const RESOURCE_IDS = Object.keys(DEFS) as readonly ResourceId[];

export function emptyStocks(): Stocks {
  return Object.fromEntries(RESOURCE_IDS.map((id) => [id, 0])) as Stocks;
}
