import { describe, expect, it } from 'vitest';
import { draftGhostColor, rotateBuildYaw } from '../../src/gameView/buildPlacement';

describe('build placement draft', () => {
  it('rotates the ghost by 45 degrees', () => {
    expect(rotateBuildYaw(0)).toBeCloseTo(Math.PI / 4);
    expect(rotateBuildYaw(Math.PI / 4)).toBeCloseTo(Math.PI / 2);
  });

  it('tints a valid placement draft warm and an invalid draft red', () => {
    expect(draftGhostColor(true)).toEqual([0.96, 0.88, 0.7]);
    const invalid = draftGhostColor(false);
    expect(invalid[0]).toBeGreaterThan(invalid[1]);
    expect(invalid[0]).toBeGreaterThan(invalid[2]);
  });
});
