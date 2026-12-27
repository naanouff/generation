import { createCampNavMesh, planCampRoute } from './blockout/campNavPlanner';
import type { NavPathPoint } from './blockout/navPath';

type CampNavWorkerRequest =
  | { type: 'init'; vertices: Float32Array; indices: Uint32Array }
  | {
      type: 'plan';
      requestId: number;
      entity: number;
      start: NavPathPoint;
      reserved?: NavPathPoint[][];
      destination?: NavPathPoint | null;
    };

let mesh: ReturnType<typeof createCampNavMesh> | null = null;

self.addEventListener('message', (event: MessageEvent<CampNavWorkerRequest>) => {
  const message = event.data;
  if (message.type === 'init') {
    mesh = createCampNavMesh(message.vertices, message.indices);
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
