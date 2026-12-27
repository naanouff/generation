import { BALANCE } from '../balance';
import type { Job } from './inhabitants';
import type { ResourceAmounts } from './resources';
import type { StructureState, WorldPoint } from './structures';

export type StructureInstance = {
  readonly id: string;
  readonly kind: string;
  readonly position: WorldPoint;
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
    drying: { x: -3.8, z: 7.4 },
    building: { x: 3.6, z: 6.8 },
  } satisfies Record<Job, WorldPoint>,
  woodStock: { x: -2.6, z: 2.2 },
  foodStock: { x: 2.8, z: 2.4 },
} as const;

const POST_KINDS: Record<Job, string> = {
  gathering: 'gathering_post',
  hunting: 'hunting_post',
  wood: 'wood_post',
  drying: 'drying_post',
  building: 'building_post',
};

export function createCampStructures(): StructureInstance[] {
  return [
    hutInstance(0, 'standing'),
    hutInstance(1, 'standing'),
    hutInstance(2, 'plot'),
    {
      id: 'dryer',
      kind: 'dryer',
      position: CAMP_POINTS.dryer,
      state: 'plot',
    },
    {
      id: 'fire',
      kind: 'campfire',
      position: CAMP_POINTS.fire,
      state: 'standing',
      lit: true,
    },
    postInstance('gathering'),
    postInstance('hunting'),
    postInstance('wood'),
    postInstance('drying'),
    postInstance('building'),
    {
      id: 'storage:wood',
      kind: 'wood_pile',
      position: CAMP_POINTS.woodStock,
      state: 'standing',
      stored: { wood: BALANCE.startWood },
    },
    {
      id: 'storage:food',
      kind: 'food_cache',
      position: CAMP_POINTS.foodStock,
      state: 'standing',
      stored: { fresh: BALANCE.startFresh, dried: BALANCE.startDried },
    },
  ];
}

function hutInstance(index: 0 | 1 | 2, state: StructureState): StructureInstance {
  return {
    id: `hut:${index}`,
    kind: 'hut',
    position: CAMP_POINTS.huts[index]!,
    state,
  };
}

function postInstance(job: Job): StructureInstance {
  return {
    id: `post:${job}`,
    kind: POST_KINDS[job],
    position: CAMP_POINTS.posts[job],
    state: 'standing',
  };
}
