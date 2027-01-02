import { describe, expect, it, vi } from 'vitest';
import type { CampNavMeshBake } from '../src/mocup/blockout/valleyNavMesh';
import {
  acceptCampNavPlan,
  createCampNavPlanQueue,
  createWorkerCampNavPlanner,
  type CampNavWorker,
} from '../src/mocup/campNavPlannerClient';

describe('camp nav planner client', () => {
  it('keeps only the latest plan reply for an inhabitant', () => {
    const queue = createCampNavPlanQueue();
    queue.expect(7, 2);
    queue.push({
      requestId: 1,
      entity: 7,
      destination: [1, 0, 1],
      path: [
        [0, 0, 0],
        [1, 0, 1],
      ],
    });
    queue.push({
      requestId: 2,
      entity: 7,
      destination: [3, 0, 2],
      path: [
        [0, 0, 0],
        [3, 0, 2],
      ],
    });

    const accepted = queue.drain().filter((reply) => acceptCampNavPlan(queue.expected(7), reply));

    expect(accepted).toHaveLength(1);
    expect(accepted[0]!.requestId).toBe(2);
    expect(accepted[0]!.destination).toEqual([3, 0, 2]);
  });

  it('logs a planner error once and stops retrying the same plan', () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const worker = fakeWorker();
    const planner = createWorkerCampNavPlanner(worker as unknown as CampNavWorker);
    const fail = (requestId: number) => worker.send({ type: 'error', requestId, message: 'triangle absent' });

    fail(planner.requestPlan(7, [0, 0, 0], [], [4, 0, 4]));
    planner.requestPlan(7, [0, 0, 0], [], [4, 0, 4]);
    expect(worker.plans()).toBe(1);

    fail(planner.requestPlan(7, [0, 0, 0], [], [5, 0, 5]));
    expect(worker.plans()).toBe(2);
    expect(logged).toHaveBeenCalledOnce();
    expect(logged.mock.calls[0]![0]).toContain('triangle absent');

    planner.start({ vertices: new Float32Array(), indices: new Uint32Array() } as CampNavMeshBake);
    planner.requestPlan(7, [0, 0, 0], [], [4, 0, 4]);
    expect(worker.plans()).toBe(3);
    logged.mockRestore();
  });
});

function fakeWorker() {
  const posted: { type: string }[] = [];
  let listener: (event: never) => void = () => undefined;
  return {
    postMessage: (message: { type: string }) => void posted.push(message),
    terminate: () => undefined,
    addEventListener(type: string, next: (event: never) => void) {
      if (type === 'message') listener = next;
    },
    send: (data: unknown) => listener({ data } as never),
    plans: () => posted.filter(({ type }) => type === 'plan').length,
  };
}
