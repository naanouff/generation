import { BALANCE } from '../balance';
import type { Season } from '../clock';
import type { ResourceNodeInstance, ResourceNodeKind } from './resourceNodes';

export type PlantLife = {
  /** Jours de pleine saison pour passer de la pousse à l’adulte. */
  readonly growDays: number;
  /** Part de croissance à partir de laquelle on la récolte. */
  readonly ripeAt: number;
  /** Une annuelle gèle au premier jour d’hiver. */
  readonly annual: boolean;
  /** Part des adultes qui meurent de vieillesse chaque année. */
  readonly deathChance: number;
  /** Jours où la plante morte reste debout. */
  readonly standsDeadDays: number;
  /** Une nouvelle pousse prend la place laissée libre. */
  readonly resprouts: boolean;
};

export type PlantStage = 'shoot' | 'young' | 'adult' | 'dead';

const TREE: PlantLife = {
  growDays: BALANCE.treeGrowDays,
  ripeAt: BALANCE.treeRipeAt,
  annual: false,
  deathChance: BALANCE.treeDeathChance,
  standsDeadDays: BALANCE.deadTreeDays,
  resprouts: true,
};

const PLANTS: Partial<Record<ResourceNodeKind, PlantLife>> = {
  broadleaf_tree: TREE,
  fir_tree: TREE,
  wild_carrot: {
    growDays: BALANCE.carrotGrowDays,
    ripeAt: BALANCE.carrotRipeAt,
    annual: true,
    deathChance: 0,
    standsDeadDays: 1,
    resprouts: true,
  },
  mushroom_patch: {
    growDays: BALANCE.mushroomGrowDays,
    ripeAt: 0,
    annual: true,
    deathChance: 0,
    standsDeadDays: 1,
    resprouts: false,
  },
};

export function plantLife(kind: ResourceNodeKind): PlantLife | null {
  return PLANTS[kind] ?? null;
}

export function isTree(kind: ResourceNodeKind): boolean {
  return plantLife(kind) === TREE;
}

export function growthRate(season: Season): number {
  if (season === 'lateSummer') return BALANCE.growthSummer;
  if (season === 'autumn') return BALANCE.growthAutumn;
  if (season === 'spring') return BALANCE.growthSpring;
  return 0;
}

export function plantStage(node: Pick<ResourceNodeInstance, 'kind' | 'growth' | 'diedOn'>): PlantStage | null {
  const plant = plantLife(node.kind);
  if (!plant) return null;
  if (node.diedOn !== null) return 'dead';
  if (node.growth >= 1) return 'adult';
  return node.growth < plant.ripeAt ? 'shoot' : 'young';
}

/** Une jeune pousse se contourne sans détour : elle ne barre pas le passage. */
export function blocksTheWay(node: ResourceNodeInstance): boolean {
  if (node.kind.includes('stone')) return true;
  return isTree(node.kind) && plantStage(node) !== 'shoot';
}
