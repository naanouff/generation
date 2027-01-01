import { BALANCE } from '../balance';
import type { Season } from '../clock';
import type { Job } from './inhabitants';
import { plantLife } from './plants';
import type { ResourceId } from './resources';
import type { WorldPoint } from './structures';

export type ResourceNodeKind =
  | 'broadleaf_tree'
  | 'fir_tree'
  | 'stone_boulder'
  | 'stone_outcrop'
  | 'berry_bush'
  | 'mushroom_patch'
  | 'wild_carrot'
  | 'nest'
  | 'stump';

export type NodeRegrowth =
  | 'none'
  | {
      readonly activeSeasons: readonly Season[];
      readonly refillOnSeason: Season;
      readonly hideWhenEmpty: boolean;
      /** Ce que le gisement regagne chaque jour, en saison. */
      readonly perDay?: number;
    };

export type ResourceNodeArchetype = {
  readonly kind: ResourceNodeKind;
  readonly label: string;
  readonly resource: ResourceId;
  readonly job: Job;
  readonly maxAmount: number;
  readonly footprintRadius: number;
  readonly regrowth: NodeRegrowth;
};

export type ResourceNodeInstance = {
  readonly id: string;
  readonly kind: ResourceNodeKind;
  readonly position: WorldPoint;
  readonly yaw: number;
  readonly scale: number;
  /** De l’autre côté de la rivière : une réserve, plus loin que tout le reste. */
  readonly farBank?: boolean;
  readonly remaining: number;
  readonly active: boolean;
  /** De 0 à 1 : une plante grandit, le reste vaut toujours 1. */
  readonly growth: number;
  /** Le jour de sa mort, tant qu’elle tient encore debout. */
  readonly diedOn: number | null;
};

export const RESOURCE_NODE_DEFS: Record<ResourceNodeKind, ResourceNodeArchetype> = {
  broadleaf_tree: {
    kind: 'broadleaf_tree',
    label: 'Arbre feuillu',
    resource: 'wood',
    job: 'wood',
    maxAmount: BALANCE.treeWood,
    footprintRadius: 1.1,
    regrowth: 'none',
  },
  fir_tree: {
    kind: 'fir_tree',
    label: 'Sapin',
    resource: 'wood',
    job: 'wood',
    maxAmount: BALANCE.treeWood,
    footprintRadius: 1.1,
    regrowth: 'none',
  },
  stone_boulder: {
    kind: 'stone_boulder',
    label: 'Gros bloc',
    resource: 'stone',
    job: 'stone',
    maxAmount: BALANCE.boulderStone,
    footprintRadius: 1.2,
    regrowth: 'none',
  },
  stone_outcrop: {
    kind: 'stone_outcrop',
    label: 'Affleurement',
    resource: 'stone',
    job: 'stone',
    maxAmount: BALANCE.outcropStone,
    footprintRadius: 0.9,
    regrowth: 'none',
  },
  berry_bush: {
    kind: 'berry_bush',
    label: 'Buisson à baies',
    resource: 'fruit',
    job: 'gathering',
    maxAmount: BALANCE.berryAmount,
    footprintRadius: 0.7,
    regrowth: { activeSeasons: ['lateSummer', 'autumn'], refillOnSeason: 'lateSummer', hideWhenEmpty: false },
  },
  mushroom_patch: {
    kind: 'mushroom_patch',
    label: 'Champignons',
    resource: 'vegetable',
    job: 'gathering',
    maxAmount: BALANCE.mushroomAmount,
    footprintRadius: 0.55,
    regrowth: { activeSeasons: ['autumn'], refillOnSeason: 'autumn', hideWhenEmpty: true },
  },
  wild_carrot: {
    kind: 'wild_carrot',
    label: 'Carotte sauvage',
    resource: 'vegetable',
    job: 'gathering',
    maxAmount: BALANCE.carrotAmount,
    footprintRadius: 0.4,
    regrowth: 'none',
  },
  nest: {
    kind: 'nest',
    label: 'Nid',
    resource: 'egg',
    job: 'gathering',
    maxAmount: BALANCE.nestAmount,
    footprintRadius: 0.45,
    regrowth: {
      activeSeasons: ['spring', 'lateSummer', 'autumn'],
      refillOnSeason: 'spring',
      hideWhenEmpty: false,
      perDay: BALANCE.nestLaysPerDay,
    },
  },
  /** La trace d’un arbre abattu sur la berge. Elle ne donne rien, et reste. */
  stump: {
    kind: 'stump',
    label: 'Souche',
    resource: 'wood',
    job: 'wood',
    maxAmount: 0,
    footprintRadius: 0.5,
    regrowth: 'none',
  },
};

export function resourceNodeDef(kind: ResourceNodeKind): ResourceNodeArchetype {
  return RESOURCE_NODE_DEFS[kind];
}

export function nodeIsHarvestable(node: ResourceNodeInstance, season: Season): boolean {
  if (!node.active || node.remaining <= 0) return false;
  if (node.diedOn === null && node.growth < (plantLife(node.kind)?.ripeAt ?? 0)) return false;
  const def = resourceNodeDef(node.kind);
  if (def.regrowth === 'none') {
    if (def.job === 'gathering' && season === 'winter') return false;
    return true;
  }
  return def.regrowth.activeSeasons.includes(season);
}
