import { describe, expect, it } from 'vitest';
import { armIkForTool, reachHandTarget } from '../src/mocup/blockout/inhabitantIk';

describe('inhabitant hand IK', () => {
  it('reaches a hand target within the arm length', () => {
    const result = reachHandTarget({
      root: [0, 0, 0],
      mid: [0, 0.3, 0],
      end: [0, 0.6, 0],
      target: [0.12, 0.42, 0],
    });

    expect(result.reached).toBe(true);
    expect(distance(result.end, [0.12, 0.42, 0])).toBeLessThan(1e-4);
  });

  it('stops at full extension when the target is too far', () => {
    const result = reachHandTarget({
      root: [0, 0, 0],
      mid: [0, 0.3, 0],
      end: [0, 0.6, 0],
      target: [0, 2, 0],
    });

    expect(result.reached).toBe(false);
    expect(distance([0, 0, 0], result.end)).toBeCloseTo(0.6, 4);
    expect(distance(result.mid, result.end)).toBeCloseTo(0.3, 4);
  });

  it('leaves the other arm on the clip when only one hand holds the basket', () => {
    expect(armIkForTool('basket')).toEqual({ left: false, right: true });
    expect(armIkForTool('axe')).toEqual({ left: true, right: false });
    expect(armIkForTool(null)).toEqual({ left: false, right: false });
  });
});

function distance(
  from: readonly [number, number, number],
  to: readonly [number, number, number]
): number {
  return Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
}
