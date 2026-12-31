import { describe, expect, it } from 'vitest';
import { portraitLens } from '../../src/avatar/portrait';

const head = [0, 1.6, 0] as const;
const from = (z: number) => portraitLens({ eye: [0, 1.6, z], target: [0, 1.6, 0] }, head);

describe('portrait lens', () => {
  it('is sharp on the person, wherever the camera stands', () => {
    expect(from(1.35).focus).toBeCloseTo(1.35);
    expect(from(3.6).focus).toBeCloseTo(3.6);
  });

  it('blurs a face shot fully and a full body shot less', () => {
    expect(from(1.35).blur).toBe(1);
    expect(from(3.6).blur).toBeLessThan(0.6);
    expect(from(3.6).blur).toBeGreaterThan(0.2);
  });

  it('changes without a jump while zooming', () => {
    let before = from(1).blur;
    for (let z = 1.1; z < 6; z += 0.1) {
      const { blur } = from(z);
      expect(blur).toBeLessThanOrEqual(before);
      expect(before - blur).toBeLessThan(0.05);
      before = blur;
    }
  });
});
