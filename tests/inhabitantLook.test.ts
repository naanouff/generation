import { describe, expect, it } from 'vitest';
import {
  HEAD_YAW_MAX,
  NECK_YAW_MAX,
  splitLookYaw,
  turnToward,
} from '../src/mocup/blockout/inhabitantLook';

describe('inhabitant look', () => {
  it('splits a look yaw between the neck and the head', () => {
    const split = splitLookYaw(0.9);

    expect(split.neck).toBeGreaterThan(0);
    expect(split.head).toBeGreaterThan(0);
    expect(split.neck + split.head).toBeCloseTo(0.9, 5);
  });

  it('stops the neck and the head before the neck would break', () => {
    const split = splitLookYaw(3);

    expect(Math.abs(split.neck)).toBeLessThanOrEqual(NECK_YAW_MAX + 1e-6);
    expect(Math.abs(split.head)).toBeLessThanOrEqual(HEAD_YAW_MAX + 1e-6);
    expect(Math.abs(split.neck + split.head)).toBeLessThan(3);
  });

  it('turns the body toward a heading without jumping in one step', () => {
    const next = turnToward(0, Math.PI / 2, 0.2);

    expect(next).toBeGreaterThan(0);
    expect(next).toBeLessThan(Math.PI / 2);
  });
});
