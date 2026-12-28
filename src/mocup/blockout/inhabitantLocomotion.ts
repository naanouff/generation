import { WALK_ALIGN_RADIANS } from './inhabitantGait';
import { NAV_WALK_SPEED } from '../navPace';

export const LOCOMOTION_FADE_SECONDS = 0.25;
export const LOCOMOTION_WALK_SPEED = NAV_WALK_SPEED;
export const LOCOMOTION_RUN_SPEED = 5.2;
export const INJURED_HEALTH = 50;

export type LocomotionState = 'Wait' | 'Turn' | 'Locomote' | 'Work';

export type LocomotionBlend = {
  idle: number;
  walk: number;
  run: number;
};

export type LocomotionInput = {
  translating: boolean;
  headingError: number;
  hasPath: boolean;
  arrived: boolean;
  workClip: string | null;
  speed: number;
  health: number;
  tripId: string;
  clipEnded?: boolean;
};

export type LocomotionOutput = {
  state: LocomotionState;
  clip: string;
  blend: LocomotionBlend;
  fade: number;
};

const WAIT_CLIPS = [
  'Idle_3',
  'Idle_4',
  'Idle_7',
  'Idle_9',
  'Long_Breathe_and_Look_Around',
  'Short_Breathe_and_Look_Around',
] as const;

const MALE_WALKS = ['Walking', 'Casual_Walk', 'Confident_Strut', 'Proud_Strut'] as const;
const FEMALE_WALKS = [...MALE_WALKS, 'Walking_Woman'] as const;
const CHILD_WALKS = ['Walking', 'Skip_Forward'] as const;
const RUN_CLIPS = ['Running', 'Run_02', 'Run_03', 'run_fast_5_inplace'] as const;

export function blendLocomotionWeights(speed: number): LocomotionBlend {
  if (speed <= 0) return { idle: 1, walk: 0, run: 0 };
  if (speed < LOCOMOTION_WALK_SPEED) {
    const walk = speed / LOCOMOTION_WALK_SPEED;
    return { idle: 1 - walk, walk, run: 0 };
  }
  if (speed >= LOCOMOTION_RUN_SPEED) return { idle: 0, walk: 0, run: 1 };
  const run = (speed - LOCOMOTION_WALK_SPEED) / (LOCOMOTION_RUN_SPEED - LOCOMOTION_WALK_SPEED);
  return { idle: 0, walk: 1 - run, run };
}

export function createLocomotionMachine(options: { seed: number; body: string }) {
  let rng = options.seed || 1;
  let state: LocomotionState = 'Wait';
  let clip: string = WAIT_CLIPS[0];
  let tripId = '';
  let walkClip = pickWalk(options.body, rng);
  let runClip = pick(RUN_CLIPS, rng);
  let fade = 1;

  const next = () => {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
    return rng / 0x100000000;
  };

  return {
    step(input: LocomotionInput, deltaTime: number): LocomotionOutput {
      if (input.tripId !== tripId) {
        tripId = input.tripId;
        walkClip = pickWalk(options.body, Math.floor(next() * 1e9));
        runClip = pick(RUN_CLIPS, Math.floor(next() * 1e9));
      }

      const nextState = chooseState(input);
      const nextClip = chooseClip(nextState, input, {
        walkClip,
        runClip,
        waitClip: clip,
        headingError: input.headingError,
        nextIdle: () => pick(WAIT_CLIPS, Math.floor(next() * 1e9)),
      });

      if (nextState !== state || nextClip !== clip) {
        fade = 0;
      }
      state = nextState;
      clip = nextClip;
      fade = Math.min(1, fade + deltaTime / LOCOMOTION_FADE_SECONDS);

      return {
        state,
        clip,
        blend: blendLocomotionWeights(input.translating ? input.speed : 0),
        fade,
      };
    },
  };
}

function chooseState(input: LocomotionInput): LocomotionState {
  if (input.translating) return 'Locomote';
  if (input.hasPath && Math.abs(input.headingError) > WALK_ALIGN_RADIANS) return 'Turn';
  if (input.arrived && input.workClip) return 'Work';
  return 'Wait';
}

function chooseClip(
  state: LocomotionState,
  input: LocomotionInput,
  clips: {
    walkClip: string;
    runClip: string;
    waitClip: string;
    headingError: number;
    nextIdle: () => string;
  }
): string {
  if (state === 'Turn') return clips.headingError < 0 ? 'Idle_Turn_Left' : 'Idle_Turn_Right';
  if (state === 'Work') return input.workClip ?? clips.waitClip;
  if (state === 'Locomote') {
    if (input.health < INJURED_HEALTH) return 'Injured_Walk';
    return input.speed > (LOCOMOTION_WALK_SPEED + LOCOMOTION_RUN_SPEED) / 2 ? clips.runClip : clips.walkClip;
  }
  if (input.clipEnded) return clips.nextIdle();
  return (WAIT_CLIPS as readonly string[]).includes(clips.waitClip)
    ? clips.waitClip
    : 'Short_Breathe_and_Look_Around';
}

function pickWalk(body: string, seed: number): string {
  if (body === 'corps-h-enfant' || body === 'corps-f-enfant') return pick(CHILD_WALKS, seed);
  if (body.startsWith('corps-f-')) return pick(FEMALE_WALKS, seed);
  return pick(MALE_WALKS, seed);
}

function pick<T extends string>(values: readonly T[], seed: number): T {
  return values[Math.abs(seed) % values.length]!;
}
