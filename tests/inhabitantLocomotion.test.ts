import { describe, expect, it } from 'vitest';
import {
  LOCOMOTION_FADE_SECONDS,
  blendLocomotionWeights,
  createLocomotionMachine,
} from '../src/mocup/blockout/inhabitantLocomotion';

describe('inhabitant locomotion machine', () => {
  it('moves Wait to Turn to Locomote to Work to Wait from heading, translation, and work gesture', () => {
    const machine = createLocomotionMachine({ seed: 1, body: 'corps-h-adulte' });

    expect(machine.step(idleInput(), 0.016).state).toBe('Wait');
    expect(machine.step({ ...idleInput(), headingError: 1.2, hasPath: true }, 0.016).state).toBe('Turn');
    expect(machine.step({ ...idleInput(), translating: true, speed: 1.3, hasPath: true }, 0.016).state).toBe(
      'Locomote'
    );
    expect(
      machine.step({ ...idleInput(), arrived: true, workClip: 'Attack' }, 0.016).state
    ).toBe('Work');
    expect(machine.step(idleInput(), 0.016).state).toBe('Wait');
  });

  it('keeps idle at rest, walk near 1.3 m/s, run near 5.2 m/s, and weights summing to 1', () => {
    expect(blendLocomotionWeights(0)).toEqual({ idle: 1, walk: 0, run: 0 });
    expect(blendLocomotionWeights(1.3).walk).toBeCloseTo(1, 5);
    expect(blendLocomotionWeights(5.2).run).toBeCloseTo(1, 5);

    const mid = blendLocomotionWeights(3.25);
    expect(mid.idle).toBe(0);
    expect(mid.walk).toBeGreaterThan(0);
    expect(mid.run).toBeGreaterThan(0);
    expect(mid.idle + mid.walk + mid.run).toBeCloseTo(1, 5);
  });

  it('crossfades a state or clip change instead of jumping to weight 1 in one frame', () => {
    const machine = createLocomotionMachine({ seed: 2, body: 'corps-h-adulte' });
    machine.step(idleInput(), 0.016);
    const started = machine.step({ ...idleInput(), translating: true, speed: 1.3, hasPath: true }, 0.016);

    expect(started.state).toBe('Locomote');
    expect(started.fade).toBeLessThan(1);
    expect(started.fade).toBeGreaterThan(0);

    const later = machine.step(
      { ...idleInput(), translating: true, speed: 1.3, hasPath: true },
      LOCOMOTION_FADE_SECONDS
    );
    expect(later.fade).toBeCloseTo(1, 5);
  });

  it('plays Pull_Radish or Collect_Object for a stopped gatherer, Attack for wood, and leaves Work when translating', () => {
    const gather = createLocomotionMachine({ seed: 3, body: 'corps-f-adolescente' });
    expect(gather.step({ ...idleInput(), arrived: true, workClip: 'Pull_Radish' }, 0.016).clip).toBe(
      'Pull_Radish'
    );
    expect(gather.step({ ...idleInput(), arrived: true, workClip: 'Collect_Object' }, 0.016).clip).toBe(
      'Collect_Object'
    );

    const wood = createLocomotionMachine({ seed: 4, body: 'corps-h-adolescent' });
    expect(wood.step({ ...idleInput(), arrived: true, workClip: 'Attack' }, 0.016).clip).toBe('Attack');
    expect(wood.step({ ...idleInput(), translating: true, speed: 1.3, hasPath: true }, 0.016).state).toBe(
      'Locomote'
    );
  });

  it('keeps a walk variant stable for one trip, and can draw Skip_Forward, Walking_Woman or Injured_Walk', () => {
    const adult = createLocomotionMachine({ seed: 5, body: 'corps-h-adulte' });
    const first = adult.step(
      { ...idleInput(), translating: true, speed: 1.3, hasPath: true, tripId: 'a' },
      0.016
    );
    const again = adult.step(
      { ...idleInput(), translating: true, speed: 1.3, hasPath: true, tripId: 'a' },
      0.016
    );
    expect(again.clip).toBe(first.clip);

    const child = createLocomotionMachine({ seed: 0, body: 'corps-h-enfant' });
    const childClips = new Set<string>();
    for (let seed = 0; seed < 24; seed += 1) {
      childClips.add(
        createLocomotionMachine({ seed, body: 'corps-h-enfant' }).step(
          { ...idleInput(), translating: true, speed: 1.3, hasPath: true, tripId: `c${seed}` },
          0.016
        ).clip
      );
    }
    expect(childClips.has('Skip_Forward') || child.step({ ...idleInput(), translating: true, speed: 1.3, hasPath: true, tripId: 'skip' }, 0.016).clip === 'Skip_Forward').toBe(true);

    const womanClips = new Set<string>();
    for (let seed = 0; seed < 24; seed += 1) {
      womanClips.add(
        createLocomotionMachine({ seed, body: 'corps-f-adulte' }).step(
          { ...idleInput(), translating: true, speed: 1.3, hasPath: true, tripId: `w${seed}` },
          0.016
        ).clip
      );
    }
    expect(womanClips.has('Walking_Woman')).toBe(true);

    const hurt = createLocomotionMachine({ seed: 6, body: 'corps-h-adulte' });
    expect(
      hurt.step(
        { ...idleInput(), translating: true, speed: 1.3, hasPath: true, health: 40, tripId: 'hurt' },
        0.016
      ).clip
    ).toBe('Injured_Walk');
  });

  it('does not pick Confident_Strut, whose bent arms read as broken while walking', () => {
    const clips = new Set<string>();
    for (const body of ['corps-h-adulte', 'corps-h-adolescent', 'corps-f-adulte', 'corps-f-adolescente']) {
      for (let seed = 0; seed < 32; seed += 1) {
        clips.add(
          createLocomotionMachine({ seed, body }).step(
            { ...idleInput(), translating: true, speed: 1.3, hasPath: true, tripId: `${body}-${seed}` },
            0.016
          ).clip
        );
      }
    }

    expect(clips.has('Confident_Strut')).toBe(false);
    expect([...clips].some((clip) => clip === 'Walking' || clip === 'Casual_Walk' || clip === 'Proud_Strut')).toBe(
      true
    );
  });

  it('keeps stone, hunting, drying and building in Wait when they stop without a work clip', () => {
    const machine = createLocomotionMachine({ seed: 7, body: 'corps-h-adulte' });
    expect(machine.step({ ...idleInput(), arrived: true, workClip: null }, 0.016).state).toBe('Wait');
  });
});

function idleInput() {
  return {
    translating: false,
    headingError: 0,
    hasPath: false,
    arrived: false,
    workClip: null as string | null,
    speed: 0,
    health: 100,
    tripId: 'idle',
  };
}
