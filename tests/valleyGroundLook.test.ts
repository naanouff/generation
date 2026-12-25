import { describe, expect, it } from 'vitest';
import { sampleValleyGroundLook } from '../src/mocup/blockout/valleyGroundLook';
import { PALETTE } from '../src/mocup/palette';

describe('valley ground live look', () => {
  it('paints a meadow far from the camp as olive grass', () => {
    const [r, g, b] = sampleValleyGroundLook(18, 18);

    expect(g).toBeGreaterThan(r);
    expect(g).toBeGreaterThan(b);
  });

  it('paints the camp center as earth', () => {
    const camp = sampleValleyGroundLook(0, 0);

    expect(camp[0]).toBeGreaterThan(camp[1]);
    expect(distance(camp, PALETTE.earth)).toBeLessThan(distance(camp, PALETTE.grass));
  });

  it('varies meadow grass in readable dark and light patches', () => {
    const greens: number[] = [];

    for (let z = 12; z <= 24; z += 2) {
      for (let x = 12; x <= 24; x += 2) {
        greens.push(sampleValleyGroundLook(x, z)[1]);
      }
    }

    expect(Math.max(...greens) - Math.min(...greens)).toBeGreaterThan(0.06);
  });
});

function distance(
  a: readonly [number, number, number],
  b: readonly [number, number, number]
): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
