import { blend1DWeights } from '@naanouff/w3dts-animation';
import { describe, expect, it } from 'vitest';
import {
  WALK_ALIGN_RADIANS,
  WALK_BLEND_SECONDS,
  canWalkAlongHeading,
  stepInhabitantGait,
  stepWalkBlendSpeed,
} from '../src/mocup/blockout/inhabitantGait';
import { BODY_TURN_RATE } from '../src/mocup/blockout/inhabitantLook';

const WALK_SPEED = 1.3;

describe('inhabitant gait', () => {
  it('keeps an agent still while the body faces away from the next step', () => {
    const gait = stepInhabitantGait({
      position: [0, 0, 0],
      yaw: 0,
      path: [[2, 0, 0]],
      pathIndex: 0,
      speed: WALK_SPEED,
      arrivalRadius: 0.18,
      deltaTime: 0.1,
      turnRate: BODY_TURN_RATE,
    });

    expect(canWalkAlongHeading(Math.PI, 0)).toBe(false);
    expect(gait.translating).toBe(false);
    expect(gait.position[0]).toBeCloseTo(0, 5);
    expect(gait.position[2]).toBeCloseTo(0, 5);
    expect(gait.yaw).toBeGreaterThan(0);
    expect(gait.yaw).toBeLessThan(Math.PI / 2);
  });

  it('walks along the path once the body faces the step', () => {
    const gait = stepInhabitantGait({
      position: [0, 0, 0],
      yaw: 0,
      path: [[0, 0, 2]],
      pathIndex: 0,
      speed: WALK_SPEED,
      arrivalRadius: 0.18,
      deltaTime: 0.1,
      turnRate: BODY_TURN_RATE,
    });

    expect(canWalkAlongHeading(0, 0)).toBe(true);
    expect(WALK_ALIGN_RADIANS).toBeGreaterThan(0.2);
    expect(gait.translating).toBe(true);
    expect(gait.position[2]).toBeGreaterThan(0.1);
    expect(gait.position[0]).toBeCloseTo(0, 5);
  });

  it('ramps the walk blend up after a step and down after a stop', () => {
    const starting = stepWalkBlendSpeed({
      speed: 0,
      translating: true,
      deltaTime: 0.1,
      blendSeconds: WALK_BLEND_SECONDS,
      walkSpeed: WALK_SPEED,
    });
    const stopping = stepWalkBlendSpeed({
      speed: WALK_SPEED,
      translating: false,
      deltaTime: 0.1,
      blendSeconds: WALK_BLEND_SECONDS,
      walkSpeed: WALK_SPEED,
    });
    const mid = blend1DWeights(starting, WALK_SPEED);

    expect(starting).toBeGreaterThan(0);
    expect(starting).toBeLessThan(WALK_SPEED);
    expect(stopping).toBeGreaterThan(0);
    expect(stopping).toBeLessThan(WALK_SPEED);
    expect(mid.idle).toBeGreaterThan(0);
    expect(mid.walk).toBeGreaterThan(0);
    expect(mid.idle + mid.walk).toBeCloseTo(1, 5);
  });
});
