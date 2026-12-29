import type { Colony } from '../game/colony';
import { bakeCampNavMesh, navObstacleKey, type CampNavMeshBake } from './blockout/valleyNavMesh';
import { bakeValley } from './blockout/valleyHeight';
import { createCampNavMesh, planCampRoute } from './blockout/campNavPlanner';
import type { NavPathPoint } from './blockout/navPath';

export type CampNavPlanReply = {
  requestId: number;
  entity: number;
  destination: NavPathPoint | null;
  path: NavPathPoint[];
};

export type CampNavBakeReply = {
  key: string;
  bake: CampNavMeshBake;
};

export type CampNavPlanner = {
  start: (bake: CampNavMeshBake) => void;
  requestBake?: (colony: Colony) => void;
  drainBake?: () => CampNavBakeReply | null;
  requestPlan: (
    entity: number,
    start: NavPathPoint,
    reserved?: ReadonlyArray<ReadonlyArray<NavPathPoint>>,
    destination?: NavPathPoint | null
  ) => number;
  drain: () => CampNavPlanReply[];
};

export function acceptCampNavPlan(
  expectedRequestId: number | undefined,
  reply: CampNavPlanReply
): boolean {
  return expectedRequestId === reply.requestId;
}

export function createCampNavPlanQueue(): {
  expect: (entity: number, requestId: number) => void;
  expected: (entity: number) => number | undefined;
  push: (reply: CampNavPlanReply) => void;
  drain: () => CampNavPlanReply[];
} {
  const expectedIds = new Map<number, number>();
  const replies: CampNavPlanReply[] = [];
  return {
    expect(entity, requestId) {
      expectedIds.set(entity, requestId);
    },
    expected(entity) {
      return expectedIds.get(entity);
    },
    push(reply) {
      replies.push(reply);
    },
    drain() {
      return replies.splice(0, replies.length);
    },
  };
}

export function createCampNavPlanner(): CampNavPlanner {
  if (typeof Worker === 'function') {
    try {
      return createWorkerCampNavPlanner();
    } catch {
      return createSyncCampNavPlanner();
    }
  }
  return createSyncCampNavPlanner();
}

function createSyncCampNavPlanner(): CampNavPlanner {
  const queue = createCampNavPlanQueue();
  let mesh: ReturnType<typeof createCampNavMesh> | null = null;
  let nextRequestId = 1;
  let baked: CampNavBakeReply | null = null;

  return {
    start(bake) {
      mesh = createCampNavMesh(bake.vertices, bake.indices);
    },
    requestBake(colony) {
      baked = { key: navObstacleKey(colony), bake: bakeCampNavMesh(bakeValley(), colony) };
    },
    drainBake() {
      const next = baked;
      baked = null;
      return next;
    },
    requestPlan(entity, start, reserved = [], destination = null) {
      const requestId = nextRequestId;
      nextRequestId += 1;
      queue.expect(entity, requestId);
      const planned = mesh
        ? planCampRoute(mesh, start, destination, Math.random, reserved)
        : { destination: null, path: [] };
      queue.push({
        requestId,
        entity,
        destination: planned.destination,
        path: planned.path,
      });
      return requestId;
    },
    drain() {
      return queue.drain();
    },
  };
}

function createWorkerCampNavPlanner(): CampNavPlanner {
  const queue = createCampNavPlanQueue();
  const worker = new Worker(new URL('./navWorker.ts', import.meta.url), { type: 'module' });
  let nextRequestId = 1;
  let baked: CampNavBakeReply | null = null;

  worker.addEventListener('message', (event: MessageEvent<CampNavPlanReply | ({ type: 'bake' } & CampNavBakeReply)>) => {
    if ('type' in event.data && event.data.type === 'bake') {
      baked = { key: event.data.key, bake: event.data.bake };
      return;
    }
    queue.push(event.data as CampNavPlanReply);
  });

  return {
    start(bake) {
      worker.postMessage({
        type: 'init',
        vertices: bake.vertices,
        indices: bake.indices,
      });
    },
    requestBake(colony) {
      worker.postMessage({ type: 'bake', key: navObstacleKey(colony), colony });
    },
    drainBake() {
      const next = baked;
      baked = null;
      return next;
    },
    requestPlan(entity, start, reserved = [], destination = null) {
      const requestId = nextRequestId;
      nextRequestId += 1;
      queue.expect(entity, requestId);
      worker.postMessage({
        type: 'plan',
        requestId,
        entity,
        start,
        reserved,
        destination,
      });
      return requestId;
    },
    drain() {
      return queue.drain();
    },
  };
}
