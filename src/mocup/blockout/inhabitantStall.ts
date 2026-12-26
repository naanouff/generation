export const STALL_PROGRESS = 0.05;
export const STALL_SECONDS = 2;

export type StallWatchState = {
  waypointIndex: number;
  bestDistance: number;
  elapsed: number;
};

export type StallWatchInput = {
  waypointIndex: number;
  distance: number;
  deltaTime: number;
};

export type StallWatchResult = {
  state: StallWatchState;
  stalled: boolean;
};

export function createStallWatch(): StallWatchState {
  return {
    waypointIndex: -1,
    bestDistance: Number.POSITIVE_INFINITY,
    elapsed: 0,
  };
}

export function stepStallWatch(state: StallWatchState, input: StallWatchInput): StallWatchResult {
  if (input.waypointIndex !== state.waypointIndex) {
    return {
      state: {
        waypointIndex: input.waypointIndex,
        bestDistance: input.distance,
        elapsed: 0,
      },
      stalled: false,
    };
  }

  if (input.distance <= state.bestDistance - STALL_PROGRESS) {
    return {
      state: {
        waypointIndex: input.waypointIndex,
        bestDistance: input.distance,
        elapsed: 0,
      },
      stalled: false,
    };
  }

  const elapsed = state.elapsed + input.deltaTime;
  return {
    state: {
      waypointIndex: state.waypointIndex,
      bestDistance: Math.min(state.bestDistance, input.distance),
      elapsed,
    },
    stalled: elapsed + 1e-9 >= STALL_SECONDS,
  };
}
