import { KNEEL_CLIP, SIT_CLIP, SLEEP_CLIP } from '../../gameView/inhabitantClip';
import type { PoseLayer } from './locomotionPlayback';

export const INJURED_HEALTH = 50;
/** Se coucher et se lever passent chacun par deux poses, à genoux et assis. */
const BED_STEP_SECONDS = 0.75;
export const LIE_DOWN_SECONDS = BED_STEP_SECONDS * 2;
export const GET_UP_SECONDS = BED_STEP_SECONDS * 2;

const REST_CLIP = 'Short_Breathe_and_Look_Around';

export type LocomotionState = 'Wait' | 'Turn' | 'Locomote' | 'Work' | 'LieDown' | 'Sleep' | 'GetUp';

export type LocomotionInput = {
  /** Vitesse réelle au sol, en m/s de jeu, ramenée à un corps adulte. */
  speed: number;
  /** Vitesse de rotation du corps, en rad/s de jeu ; positive vers la gauche. */
  turnRate: number;
  arrived: boolean;
  workClip: string | null;
  health: number;
  clipEnded?: boolean;
};

export type LocomotionOutput = {
  state: LocomotionState;
  /** Change à chaque nouvelle pose : le lecteur ouvre alors un fondu de `transition` secondes. */
  poseId: number;
  transition: number;
  layers: PoseLayer[];
  /** Vitesse de lecture des clips qui ne marchent pas. */
  rate: number;
};

const WAIT_CLIPS = [
  'Idle_3',
  'Idle_4',
  'Idle_7',
  'Idle_9',
  'Long_Breathe_and_Look_Around',
  REST_CLIP,
] as const;

const MALE_WALKS = ['Casual_Walk', 'Walking'] as const;
const FEMALE_WALKS = ['Walking_Woman', 'Casual_Walk', 'Walking'] as const;
const CHILD_WALKS = ['Skip_Forward', 'Walking'] as const;
const RUNS = ['Running', 'Run_03', 'Run_02'] as const;

const FULL_WALK_SPEED = 0.6;
const LAST_WALK_SPEED = 1.5;
const FULL_RUN_SPEED = 2.2;

const STEP_OFF_SPEED = 0.15;
const STAND_STILL_SPEED = 0.06;
const START_TURN_RATE = 0.8;
const END_TURN_RATE = 0.3;
const TURN_CLIP_RATE = { left: 2.25, right: 1.65 };
const MIN_STATE_SECONDS = 0.2;

const TRANSITIONS: Record<LocomotionState, number> = {
  Wait: 0.4,
  Turn: 0.2,
  Locomote: 0.25,
  Work: 0.4,
  LieDown: BED_STEP_SECONDS,
  Sleep: 1.1,
  GetUp: BED_STEP_SECONDS,
};
const IDLE_CHANGE_SECONDS = 0.7;

export function gaitWeights(speed: number): { idle: number; walk: number; run: number } {
  const moving = clamp01(speed / FULL_WALK_SPEED);
  const run = clamp01((speed - LAST_WALK_SPEED) / (FULL_RUN_SPEED - LAST_WALK_SPEED));
  return { idle: 1 - moving, walk: moving - run, run };
}

/** Couché ou en train de se lever : le corps ne se déplace pas. */
export function isGrounded(state: LocomotionState): boolean {
  return state === 'LieDown' || state === 'Sleep' || state === 'GetUp';
}

export function createLocomotionMachine(options: { seed: number; body: string }) {
  let rng = options.seed || 1;
  const next = (): number => {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
    return rng / 0x100000000;
  };
  // Chacun garde sa démarche : on reconnaît quelqu’un à son pas.
  const walkClip = pick(walksFor(options.body), options.seed);
  const runClip = pick(RUNS, options.seed);

  let state: LocomotionState = 'Wait';
  let elapsed = 0;
  let clip = drawIdle('');
  let poseId = 0;
  let transition = TRANSITIONS.Wait;

  function drawIdle(current: string): string {
    const others = WAIT_CLIPS.filter((entry) => entry !== current);
    return others[Math.floor(next() * others.length)]!;
  }

  function show(nextClip: string, seconds: number): void {
    if (nextClip === clip) return;
    clip = nextClip;
    poseId += 1;
    transition = seconds;
  }

  return {
    step(input: LocomotionInput, deltaTime: number): LocomotionOutput {
      elapsed += deltaTime;
      const chosen = chooseState(state, elapsed, input);
      const changed = chosen !== state;
      if (changed) {
        state = chosen;
        elapsed = 0;
      }

      if (state === 'Wait') {
        if (changed) show(REST_CLIP, TRANSITIONS.Wait);
        else if (input.clipEnded) show(drawIdle(clip), IDLE_CHANGE_SECONDS);
      } else {
        show(clipFor(state, input, walkClip, clip, elapsed), TRANSITIONS[state]);
      }

      return {
        state,
        poseId,
        transition,
        layers:
          state === 'Locomote'
            ? gaitLayers(input, walkClip, runClip)
            : [{ clip, weight: 1 }],
        rate: state === 'Turn' ? turnPlayback(input.turnRate) : 1,
      };
    },
  };
}

function chooseState(state: LocomotionState, elapsed: number, input: LocomotionInput): LocomotionState {
  const bedtime = input.arrived && input.workClip === SLEEP_CLIP;
  if (state === 'LieDown' || state === 'Sleep') {
    if (!bedtime) return 'GetUp';
    return elapsed >= LIE_DOWN_SECONDS ? 'Sleep' : state;
  }
  if (state === 'GetUp' && elapsed < GET_UP_SECONDS) return state;
  if ((state === 'Turn' || state === 'Locomote') && elapsed < MIN_STATE_SECONDS) return state;

  if (input.speed > (state === 'Locomote' ? STAND_STILL_SPEED : STEP_OFF_SPEED)) return 'Locomote';
  if (Math.abs(input.turnRate) > (state === 'Turn' ? END_TURN_RATE : START_TURN_RATE)) return 'Turn';
  if (bedtime) return 'LieDown';
  if (input.arrived && input.workClip && input.workClip !== SLEEP_CLIP) return 'Work';
  return 'Wait';
}

function clipFor(
  state: Exclude<LocomotionState, 'Wait'>,
  input: LocomotionInput,
  walkClip: string,
  current: string,
  elapsed: number
): string {
  switch (state) {
    case 'Locomote':
      return walkClip;
    case 'Turn':
      // Le côté se choisit en entrant : une hésitation du cap ne fait pas changer de pied.
      if (elapsed > 0) return current;
      return input.turnRate > 0 ? 'Idle_Turn_Left' : 'Idle_Turn_Right';
    case 'Work':
      return input.workClip ?? current;
    case 'Sleep':
      return SLEEP_CLIP;
    case 'LieDown':
      return elapsed < BED_STEP_SECONDS ? KNEEL_CLIP : SIT_CLIP;
    case 'GetUp':
      return elapsed < BED_STEP_SECONDS ? SIT_CLIP : KNEEL_CLIP;
  }
}

function gaitLayers(input: LocomotionInput, walkClip: string, runClip: string): PoseLayer[] {
  const { idle, walk, run } = gaitWeights(input.speed);
  const layers: PoseLayer[] =
    input.health < INJURED_HEALTH
      ? [
          { clip: REST_CLIP, weight: idle },
          { clip: 'Walking', weight: (walk + run) / 2 },
          { clip: 'Injured_Walk', weight: (walk + run) / 2 },
        ]
      : [
          { clip: REST_CLIP, weight: idle },
          { clip: walkClip, weight: walk },
          { clip: runClip, weight: run },
        ];
  return layers.filter((layer) => layer.weight > 1e-3);
}

function turnPlayback(turnRate: number): number {
  const filmed = turnRate > 0 ? TURN_CLIP_RATE.left : TURN_CLIP_RATE.right;
  return Math.min(2.2, Math.max(0.5, Math.abs(turnRate) / filmed));
}

function walksFor(body: string): readonly string[] {
  if (body === 'corps-h-enfant' || body === 'corps-f-enfant') return CHILD_WALKS;
  return /^corps-(f-|awa$)/.test(body) ? FEMALE_WALKS : MALE_WALKS;
}

function pick(values: readonly string[], seed: number): string {
  return values[Math.abs(seed) % values.length]!;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
