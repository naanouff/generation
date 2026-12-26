import { describe, expect, it } from 'vitest';
import {
  STALL_PROGRESS,
  STALL_SECONDS,
  createStallWatch,
  stepStallWatch,
} from '../src/mocup/blockout/inhabitantStall';

const STEP = 1 / 60;

describe('inhabitant stall', () => {
  it('flags an agent that makes no progress toward its waypoint', () => {
    let state = createStallWatch();
    let stalled = false;
    const steps = Math.ceil((STALL_SECONDS + STEP) / STEP);

    for (let index = 0; index < steps; index += 1) {
      const next = stepStallWatch(state, {
        waypointIndex: 1,
        distance: 2,
        deltaTime: STEP,
      });
      state = next.state;
      stalled = next.stalled;
    }

    expect(stalled).toBe(true);
  });

  it('does not flag an agent turning in place briefly', () => {
    let state = createStallWatch();
    let stalled = false;
    const turnSeconds = Math.PI / 2.4;
    const steps = Math.ceil(turnSeconds / STEP);

    for (let index = 0; index < steps; index += 1) {
      const next = stepStallWatch(state, {
        waypointIndex: 0,
        distance: 1.4,
        deltaTime: STEP,
      });
      state = next.state;
      stalled = next.stalled;
    }

    expect(turnSeconds).toBeLessThan(STALL_SECONDS);
    expect(stalled).toBe(false);
  });

  it('resets when the waypoint advances', () => {
    let state = createStallWatch();
    const holdSteps = Math.ceil((STALL_SECONDS * 0.75) / STEP);

    for (let index = 0; index < holdSteps; index += 1) {
      state = stepStallWatch(state, {
        waypointIndex: 0,
        distance: 1.2,
        deltaTime: STEP,
      }).state;
    }

    const advanced = stepStallWatch(state, {
      waypointIndex: 1,
      distance: 1.1,
      deltaTime: STEP,
    });

    expect(advanced.stalled).toBe(false);
    expect(advanced.state.elapsed).toBe(0);
  });

  it('resets when the agent closes in on the waypoint', () => {
    let state = createStallWatch();
    state = stepStallWatch(state, {
      waypointIndex: 0,
      distance: 2,
      deltaTime: STALL_SECONDS * 0.8,
    }).state;

    const progressed = stepStallWatch(state, {
      waypointIndex: 0,
      distance: 2 - STALL_PROGRESS,
      deltaTime: STEP,
    });

    expect(progressed.stalled).toBe(false);
    expect(progressed.state.elapsed).toBe(0);
  });
});
