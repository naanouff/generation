import { describe, expect, it } from 'vitest';
import {
  acceptCampNavPlan,
  createCampNavPlanQueue,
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
});
