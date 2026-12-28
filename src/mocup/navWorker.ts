import type { Colony } from '../game/colony';
import { createCampNavMesh, planCampRoute } from './blockout/campNavPlanner';
import type { NavPathPoint } from './blockout/navPath';
import { bakeCampNavMesh } from './blockout/valleyNavMesh';
import { bakeValley } from './blockout/valleyHeight';

type CampNavWorkerRequest =
  | { type: 'init'; vertices: Float32Array; indices: Uint32Array }
  | { type: 'bake'; key: string; colony: Colony }
  | {
      type: 'plan';
      requestId: number;
      entity: number;
      start: NavPathPoint;
      reserved?: NavPathPoint[][];
      destination?: NavPathPoint | null;
    };

let mesh: ReturnType<typeof createCampNavMesh> | null = null;
let field: ReturnType<typeof bakeValley> | null = null;

self.addEventListener('message', (event: MessageEvent<CampNavWorkerRequest>) => {
  const message = event.data;
  if (message.type === 'init') {
    mesh = createCampNavMesh(message.vertices, message.indices);
    return;
  }
  if (message.type === 'bake') {
    field ??= bakeValley();
    const bake = bakeCampNavMesh(field, message.colony);
    mesh = createCampNavMesh(bake.vertices, bake.indices);
    self.postMessage({ type: 'bake', key: message.key, bake });
    return;
  }

  const planned = mesh
    ? planCampRoute(mesh, message.start, message.destination ?? null, Math.random, message.reserved ?? [])
    : { destination: null, path: [] };
  self.postMessage({
    requestId: message.requestId,
    entity: message.entity,
    destination: planned.destination,
    path: planned.path,
  });
});
