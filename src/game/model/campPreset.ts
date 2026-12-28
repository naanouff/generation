import { BALANCE } from '../balance';
import type { Job } from './inhabitants';
import type { ResourceAmounts } from './resources';
import type { StructureState, WorldPoint } from './structures';

export type StructureInstance = {
  readonly id: string;
  readonly kind: string;
  readonly position: WorldPoint;
  readonly yaw?: number;
  readonly state: StructureState;
  readonly buildPoints?: number;
  readonly lit?: boolean;
  readonly stored?: Partial<ResourceAmounts>;
};

export const CAMP_POINTS = {
  fire: { x: 0, z: 0 },
  huts: [
    { x: -4.2, z: -2.4 },
    { x: 4.6, z: -1.8 },
    { x: 1.4, z: 4.4 },
  ],
  dryer: { x: -2.2, z: 6.1 },
  posts: {
    gathering: { x: 11.5, z: 3.2 },
    hunting: { x: 2.4, z: 12.4 },
    wood: { x: -7.8, z: 1.8 },
    stone: { x: 8.2, z: -4.6 },
    drying: { x: -3.8, z: 7.4 },
    building: { x: 3.6, z: 6.8 },
  } satisfies Record<Job, WorldPoint>,
  woodStock: { x: -2.6, z: 2.2 },
  foodStock: { x: 2.8, z: 2.4 },
  stoneStock: { x: 0.2, z: 3.4 },
} as const;

const POST_KINDS: Record<Job, string> = {
  gathering: 'gathering_post',
  hunting: 'hunting_post',
  wood: 'wood_post',
  stone: 'stone_post',
  drying: 'drying_post',
  building: 'building_post',
};

export function createCampStructures(): StructureInstance[] {
  return [
    hutInstance(0, 'standing'),
    hutInstance(1, 'standing'),
    {
      id: 'fire',
      kind: 'campfire',
      position: CAMP_POINTS.fire,
      yaw: 0,
      state: 'standing',
      lit: true,
    },
    postInstance('gathering'),
    postInstance('hunting'),
    postInstance('wood'),
    postInstance('stone'),
    postInstance('drying'),
    postInstance('building'),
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
      stored: { fresh: BALANCE.startFresh, dried: BALANCE.startDried },
    },
    {
      id: 'storage:stone',
      kind: 'stone_pile',
      position: CAMP_POINTS.stoneStock,
      yaw: 0,
      state: 'standing',
      stored: { stone: BALANCE.startStone },
    },
  ];
}

function hutInstance(index: 0 | 1, state: StructureState): StructureInstance {
  return {
    id: `hut:${index}`,
    kind: 'hut',
    position: CAMP_POINTS.huts[index]!,
    yaw: index === 0 ? 0.4 : -0.5,
    state,
  };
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
