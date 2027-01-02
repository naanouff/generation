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
  /** Arrête le calcul : la scène qui l’employait n’est plus là. */
  stop?: () => void;
};

type CampNavError = { type: 'error'; requestId: number | null; message: string };

/** Ce que le client emploie d’un worker. */
export type CampNavWorker = Pick<Worker, 'postMessage' | 'terminate' | 'addEventListener'>;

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
      return createWorkerCampNavPlanner(new Worker(new URL('./navWorker.ts', import.meta.url), { type: 'module' }));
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

export function createWorkerCampNavPlanner(worker: CampNavWorker): CampNavPlanner {
  const queue = createCampNavPlanQueue();
  const told = new Set<string>();
  /** Les trajets demandés, puis ceux qui ont échoué : le même calcul échouerait encore. */
  const asked = new Map<number, string>();
  const failed = new Set<string>();
  const tell = (cause: string): void => {
    if (told.has(cause)) return;
    told.add(cause);
    console.error(`Calcul des chemins : ${cause}`);
  };
  let nextRequestId = 1;
  let baked: CampNavBakeReply | null = null;

  worker.addEventListener('message', (event: MessageEvent<CampNavPlanReply | CampNavError | ({ type: 'bake' } & CampNavBakeReply)>) => {
    const reply = event.data;
    if (!('type' in reply)) {
      asked.delete(reply.requestId);
      queue.push(reply);
      return;
    }
    if (reply.type === 'bake') {
      baked = { key: reply.key, bake: reply.bake };
      failed.clear();
      return;
    }
    tell(reply.message);
    if (reply.requestId === null) return;
    const trip = asked.get(reply.requestId);
    asked.delete(reply.requestId);
    if (trip) failed.add(trip);
  });
  worker.addEventListener('error', (event: ErrorEvent) => tell(event.message || 'le worker ne répond pas'));
  worker.addEventListener('messageerror', () => tell('réponse illisible du worker'));

  return {
    stop: () => worker.terminate(),
    start(bake) {
      failed.clear();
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
      // Une flânerie tire un autre but à chaque fois : seul un trajet précis se reconnaît.
      const trip = destination ? `${entity}:${start.join()}>${destination.join()}` : null;
      if (trip && failed.has(trip)) return requestId;
      if (trip) asked.set(requestId, trip);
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
