import { describe, expect, it } from 'vitest';
import {
  WALK_ALIGN_RADIANS,
  brakingDistance,
  canWalkAlongHeading,
  stepInhabitantGait,
  stepStride,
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

  it('slows down and rounds a corner instead of stopping to pivot', () => {
    const step = (yaw: number) =>
      stepInhabitantGait({
        position: [0, 0, 0],
        yaw,
        path: [[0, 0, 2]],
        pathIndex: 0,
        speed: WALK_SPEED,
        arrivalRadius: 0.18,
        deltaTime: 0.02,
        turnRate: BODY_TURN_RATE,
      });

    expect(step(0.8).translating).toBe(true);
    expect(step(0.8).position[2]).toBeLessThan(step(0).position[2] * 0.7);
    expect(step(0.8).yaw).toBeLessThan(0.8);
    expect(step(1.5).translating).toBe(false);
  });

  it('gathers speed on departure, brakes near the goal, and still reaches it', () => {
    let stride = 0;
    for (let frame = 0; frame < 6; frame += 1) stride = stepStride({ stride, distance: 5, deltaTime: 1 / 60 });
    expect(stride).toBeGreaterThan(0.1);
    expect(stride).toBeLessThan(0.4);
    expect(stepStride({ stride: 1, distance: 5, deltaTime: 1 / 60 })).toBe(1);
    expect(stepStride({ stride: 1, distance: 0.45, deltaTime: 1 / 60 })).toBeCloseTo(0.5, 5);
    expect(stepStride({ stride: 1, distance: 0.01, deltaTime: 1 / 60 })).toBeGreaterThan(0.2);
    expect(stepStride({ stride: 0.05, distance: 0, deltaTime: 1 / 60 })).toBe(0);
  });

  it('measures the braking distance along the path, not as the crow flies', () => {
    expect(brakingDistance([0, 0, 0], [[0.3, 0, 0], [0.3, 0, 0.3]], 0)).toBeCloseTo(0.6, 5);
    expect(brakingDistance([0, 0, 0], [[0.3, 0, 0]], 1)).toBe(0);
  });
});
