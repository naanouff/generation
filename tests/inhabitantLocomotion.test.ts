import { describe, expect, it } from 'vitest';
import { KNEEL_CLIP, SIT_CLIP, SLEEP_CLIP } from '../src/gameView/inhabitantClip';
import {
  GET_UP_SECONDS,
  LIE_DOWN_SECONDS,
  createLocomotionMachine,
  gaitWeights,
  isGrounded,
  type LocomotionInput,
} from '../src/mocup/blockout/inhabitantLocomotion';

const STEP = 1 / 60;

describe('inhabitant locomotion machine', () => {
  it('waits, turns, walks, works, then waits again from what the body really does', () => {
    const { run } = machine();
    expect(run({}).state).toBe('Wait');
    expect(run({ turnRate: 2 }).state).toBe('Turn');
    expect(run({ speed: 1 }, 0.3).state).toBe('Locomote');
    expect(run({ arrived: true, workClip: 'Attack' }, 0.3).state).toBe('Work');
    expect(run({}).state).toBe('Wait');
  });

  it('blends idle, walk and run by speed, and jogs at commuting speed', () => {
    expect(gaitWeights(0)).toEqual({ idle: 1, walk: 0, run: 0 });
    expect(gaitWeights(1.04)).toEqual({ idle: 0, walk: 1, run: 0 });
    expect(gaitWeights(2.4)).toEqual({ idle: 0, walk: 0, run: 1 });
    for (const speed of [0.2, 0.5, 1.7, 2]) {
      const { idle, walk, run } = gaitWeights(speed);
      expect(Math.min(idle, walk, run)).toBeGreaterThanOrEqual(0);
      expect(idle + walk + run).toBeCloseTo(1, 6);
    }
  });

  it('does not flicker between standing and walking when the speed trembles', () => {
    const { run } = machine();
    run({ speed: 1 }, 0.5);
    const states = new Set<string>();
    for (let frame = 0; frame < 60; frame += 1) {
      states.add(run({ speed: frame % 2 ? 0.08 : 0.14 }).state);
    }
    expect([...states]).toEqual(['Locomote']);
  });

  it('turns with the matching side, and keeps it until the turn ends', () => {
    const left = machine();
    expect(left.run({ turnRate: 2 }).layers[0]!.clip).toBe('Idle_Turn_Left');
    expect(left.run({ turnRate: -0.5 }).layers[0]!.clip).toBe('Idle_Turn_Left');
    expect(machine().run({ turnRate: -2 }).layers[0]!.clip).toBe('Idle_Turn_Right');
  });

  it('opens one transition per new pose, and none while the gait only changes speed', () => {
    const { run } = machine();
    const before = run({}).poseId;
    const start = run({ speed: 0.5 });
    expect(start.poseId).toBe(before + 1);
    expect(start.transition).toBeGreaterThan(0.1);
    expect(run({ speed: 2.4 }).poseId).toBe(start.poseId);
  });

  it('kneels, sits, lies down, then gets up the same way before doing anything else', () => {
    const { run } = machine();
    const bed = { arrived: true, workClip: SLEEP_CLIP };
    const down = run(bed);
    expect([down.state, down.layers[0]!.clip]).toEqual(['LieDown', KNEEL_CLIP]);
    expect(run(bed, LIE_DOWN_SECONDS * 0.6).layers[0]!.clip).toBe(SIT_CLIP);
    const asleep = run(bed, LIE_DOWN_SECONDS / 2);
    expect([asleep.state, asleep.layers[0]!.clip]).toEqual(['Sleep', SLEEP_CLIP]);
    const up = run({ speed: 1 });
    expect([up.state, up.layers[0]!.clip]).toEqual(['GetUp', SIT_CLIP]);
    expect(run({ speed: 1 }, GET_UP_SECONDS * 0.6).layers[0]!.clip).toBe(KNEEL_CLIP);
    expect([down, asleep, up].every((pose) => isGrounded(pose.state))).toBe(true);
    expect(run({ speed: 1 }, GET_UP_SECONDS / 2).state).toBe('Locomote');
  });

  it('never plays the same wait twice in a row', () => {
    const { run } = machine();
    let clip = run({}).layers[0]!.clip;
    for (let turn = 0; turn < 30; turn += 1) {
      const next = run({ clipEnded: true }).layers[0]!.clip;
      expect(next).not.toBe(clip);
      clip = next;
    }
  });

  it('gives each inhabitant their own lasting gait, women and children included', () => {
    const walk = (seed: number, body: string) => machine(seed, body).run({ speed: 1 }, 0.1).layers[0]!.clip;
    const drawn = (body: string) => new Set([1, 2, 3, 4, 5, 6].map((seed) => walk(seed, body)));

    expect(walk(3, 'corps-h-adulte')).toBe(walk(3, 'corps-h-adulte'));
    expect(drawn('corps-f-adulte')).toContain('Walking_Woman');
    expect(drawn('corps-awa')).toContain('Walking_Woman');
    expect(drawn('corps-h-enfant')).toContain('Skip_Forward');
    expect(drawn('corps-h-adulte')).not.toContain('Skip_Forward');
  });

  it('drags the step of an injured inhabitant, even when hurrying', () => {
    const clips = machine().run({ speed: 2.4, health: 30 }, 0.1).layers.map((layer) => layer.clip);
    expect(clips).toEqual(['Walking', 'Injured_Walk']);
  });
});

function machine(seed = 1, body = 'corps-h-adulte') {
  const built = createLocomotionMachine({ seed, body });
  return {
    run(input: Partial<LocomotionInput>, seconds = STEP) {
      const full = { speed: 0, turnRate: 0, arrived: false, workClip: null, health: 100, ...input };
      let pose = built.step(full, STEP);
      for (let time = STEP; time < seconds; time += STEP) pose = built.step(full, STEP);
      return pose;
    },
  };
}
