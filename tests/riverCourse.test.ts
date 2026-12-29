import { describe, expect, it } from 'vitest';
import { RIVER_COURSE } from '../src/mocup/blockout/riverCourse';
import { sampleRiverHit } from '../src/mocup/blockout/valleyElevation';

describe('river course', () => {
  it('bends without corners, bed and banks alike', () => {
    let sharpest = 0;
    for (let index = 1; index < RIVER_COURSE.length - 1; index += 1) {
      const [a, b, c] = [RIVER_COURSE[index - 1]!, RIVER_COURSE[index]!, RIVER_COURSE[index + 1]!];
      const turn = Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z);
      sharpest = Math.max(sharpest, Math.abs(turn));
      expect(sampleRiverHit(b.x, b.z).dist).toBeLessThan(1e-6);
    }
    expect((sharpest * 180) / Math.PI).toBeLessThan(6);
  });

  it('counts the way downstream from 0 to 1', () => {
    expect(sampleRiverHit(-10, -36).t).toBe(0);
    expect(sampleRiverHit(-3, 36).t).toBeCloseTo(1, 6);
    expect(sampleRiverHit(-9, 0).t).toBeGreaterThan(0.4);
    expect(sampleRiverHit(-9, 0).t).toBeLessThan(0.6);
  });

  it('matches the curve the shaders draw', () => {
    const at = [-36, -22, -10, 0, 12, 24, 36];
    const x = [-10, -13, -11, -9, -11, -7, -3];
    const slope = [-0.214286, -0.038462, 0.181818, 0, 0.083333, 0.333333, 0.333333];
    for (const point of RIVER_COURSE) {
      const i = Math.max(0, at.slice(1, 6).filter((z) => point.z >= z).length);
      const h = at[i + 1]! - at[i]!;
      const t = (point.z - at[i]!) / h;
      const drawn =
        (2 * t ** 3 - 3 * t ** 2 + 1) * x[i]! + (t ** 3 - 2 * t ** 2 + t) * h * slope[i]! +
        (3 * t ** 2 - 2 * t ** 3) * x[i + 1]! + (t ** 3 - t ** 2) * h * slope[i + 1]!;
      expect(Math.abs(drawn - point.x)).toBeLessThan(0.12);
    }
  });
});
