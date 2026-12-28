import { TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import { describe, expect, it } from 'vitest';
import {
  agentNeedsNewDestination,
  pickWanderDestination,
  stepWanderPause,
} from '../src/mocup/blockout/inhabitantWander';
import { bakeValley } from '../src/mocup/blockout/valleyHeight';
import { bakeCampNavMesh, isCampWalkable } from '../src/mocup/blockout/valleyNavMesh';
import { SETTLED_SPOTS, createSettledColony } from './support/settledCamp';

describe('inhabitant wander', () => {
  it('picks a walkable destination distinct from the current pose', () => {
    const mesh = campMesh();
    const from = SETTLED_SPOTS[0]!;
    const destination = pickWanderDestination(mesh, from.x, from.z, sequenceRandom([0.17, 0.63, 0.41]));

    expect(destination).not.toBeNull();
    expect(Math.hypot(destination![0] - from.x, destination![2] - from.z)).toBeGreaterThan(0.6);
    expect(mesh.findTriangleContainingXZ(destination![0], destination![2])).toBeGreaterThanOrEqual(0);
    expect(isCampWalkable(destination![0], destination![2])).toBe(true);
  });

  it('waits after arrival, then asks for a new destination', () => {
    const waiting = stepWanderPause({ arrived: true, waitRemaining: 0, deltaTime: 0.2, pauseSeconds: 1.2 });
    const stillWaiting = stepWanderPause({
      arrived: true,
      waitRemaining: waiting.waitRemaining,
      deltaTime: 0.4,
      pauseSeconds: 1.2,
    });
    const ready = stepWanderPause({
      arrived: true,
      waitRemaining: stillWaiting.waitRemaining,
      deltaTime: 1,
      pauseSeconds: 1.2,
    });

    expect(waiting.pickNext).toBe(false);
    expect(waiting.waitRemaining).toBeCloseTo(1.2, 5);
    expect(stillWaiting.pickNext).toBe(false);
    expect(ready.pickNext).toBe(true);
    expect(ready.waitRemaining).toBe(0);
  });

  it('does not treat a pending worker route as an arrival', () => {
    expect(
      agentNeedsNewDestination({
        destination: [1, 0, 2],
        pathLength: 0,
        pathIndex: 0,
        pathPending: true,
      })
    ).toBe(false);
  });

  it('keeps an agent ready to pick while another plan is pending', () => {
    const ready = stepWanderPause({
      arrived: true,
      waitRemaining: 0.01,
      deltaTime: 0.02,
      pauseSeconds: 1.4,
    });
    const held = stepWanderPause({
      arrived: true,
      waitRemaining: ready.waitRemaining,
      ready: ready.ready,
      deltaTime: 0.2,
      pauseSeconds: 1.4,
    });

    expect(ready.pickNext).toBe(true);
    expect(ready.ready).toBe(true);
    expect(held.pickNext).toBe(true);
    expect(held.waitRemaining).toBe(0);
  });

  it('asks for a new destination when the path is missing after a failed route', () => {
    expect(
      agentNeedsNewDestination({
        destination: [1, 0, 2],
        pathLength: 0,
        pathIndex: 0,
      })
    ).toBe(true);
    expect(
      agentNeedsNewDestination({
        destination: [1, 0, 2],
        pathLength: 4,
        pathIndex: 4,
      })
    ).toBe(true);
    expect(
      agentNeedsNewDestination({
        destination: [1, 0, 2],
        pathLength: 4,
        pathIndex: 1,
      })
    ).toBe(false);
  });
});

function campMesh(): TriangleNavMesh {
  const baked = bakeCampNavMesh(bakeValley(), createSettledColony(1));
  return new TriangleNavMesh(baked.vertices, baked.indices);
}

function sequenceRandom(values: number[]): () => number {
  let index = 0;
  return () => {
    const value = values[index] ?? 0;
    index += 1;
    return value;
  };
}
