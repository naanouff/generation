import { BALANCE } from '../balance';
import { JOBS, type Job } from './inhabitants';
import type { ResourceAmounts } from './resources';
import type { StructureState, WorldPoint } from './structures';
import { VALLEY } from './valley';

export type StructureInstance = {
  readonly id: string;
  readonly kind: string;
  readonly position: WorldPoint;
  readonly yaw?: number;
  readonly state: StructureState;
  readonly buildPoints?: number;
  readonly lit?: boolean;
  /** Le jour où le champ a fini d’être semé. */
  readonly sownOn?: number;
  readonly stored?: Partial<ResourceAmounts>;
  /** La nourriture prise à l’ouverture du chantier : l’annuler rend ce que personne n’a encore mangé. */
  readonly fed?: Partial<ResourceAmounts>;
};

export const CAMP_POINTS = VALLEY.camp;

const POST_KINDS: Record<Job, string> = {
  gathering: 'gathering_post',
  hunting: 'hunting_post',
  fishing: 'fishing_post',
  wood: 'wood_post',
  stone: 'stone_post',
  water: 'water_post',
  drying: 'drying_post',
  scraping: 'scraping_post',
  sewing: 'sewing_post',
  care: 'care_post',
  building: 'building_post',
};

export function createCampStructures(): StructureInstance[] {
  return [
    ...JOBS.map(postInstance),
    {
      id: 'storage:wood',
      kind: 'wood_pile',
      position: CAMP_POINTS.woodStock,
      yaw: 0,
      state: 'standing',
      stored: { wood: BALANCE.startWood },
    },
    {
      id: 'storage:food',
      kind: 'food_cache',
      position: CAMP_POINTS.foodStock,
      yaw: 0,
      state: 'standing',
      stored: { vegetable: BALANCE.startVegetables, dried: BALANCE.startDried },
    },
    {
      id: 'storage:stone',
      kind: 'stone_pile',
      position: CAMP_POINTS.stoneStock,
      yaw: 0,
      state: 'standing',
      stored: { stone: BALANCE.startStone },
    },
    {
      id: 'storage:water',
      kind: 'water_jar',
      position: CAMP_POINTS.waterStock,
      yaw: 0,
      state: 'standing',
      stored: { water: BALANCE.startWater },
    },
    {
      id: 'storage:hides',
      kind: 'hide_pile',
      position: CAMP_POINTS.hideStock,
      yaw: 0,
      state: 'standing',
      stored: {},
    },
  ];
}

function postInstance(job: Job): StructureInstance {
  return {
    id: `post:${job}`,
    kind: POST_KINDS[job],
    position: CAMP_POINTS.posts[job],
    yaw: 0,
    state: 'standing',
  };
}
