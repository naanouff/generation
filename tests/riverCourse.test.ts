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
});
