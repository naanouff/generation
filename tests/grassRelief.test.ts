import { beforeEach, describe, expect, it } from 'vitest';
import { resetGroundWear, stampGroundWearSegment } from '../src/mocup/blockout/groundWear';
import { grassReliefHeight } from '../src/mocup/blockout/grassRelief';
import { sampleValleyGroundLook } from '../src/mocup/blockout/valleyGroundLook';

const RUN = { deltaTime: 1 / 60, paused: false, pace: 1 };

describe('valley grass relief', () => {
  beforeEach(() => {
    resetGroundWear();
  });

  it('grows taller grass where the meadow paint is darker', () => {
    const samples: Array<{ height: number; green: number }> = [];

    for (let z = 12; z <= 24; z += 1) {
      for (let x = 12; x <= 24; x += 1) {
        samples.push({
          height: grassReliefHeight(x, z),
          green: sampleValleyGroundLook(x, z)[1],
        });
      }
    }

    const grassy = samples.filter((sample) => sample.height > 0);
    expect(grassy.length).toBeGreaterThan(8);

    const darkest = grassy.reduce((best, sample) => (sample.green < best.green ? sample : best));
    const lightest = grassy.reduce((best, sample) => (sample.green > best.green ? sample : best));

    expect(darkest.green).toBeLessThan(lightest.green - 0.03);
    expect(darkest.height).toBeGreaterThan(lightest.height);
  });

  it('keeps grass off the village earth, the river and a worn passage', () => {
    expect(grassReliefHeight(0, 0)).toBe(0);
    expect(grassReliefHeight(-9, 0)).toBe(0);
    expect(grassReliefHeight(12, 8)).toBeGreaterThan(0);

    for (let pass = 0; pass < 14; pass += 1) {
      stampGroundWearSegment(10, 8, 14, 8, RUN);
    }
    expect(grassReliefHeight(12, 8)).toBe(0);
  });

  it('keeps grass out of the water where the river meets the banks', () => {
    expect(grassReliefHeight(-9 + 2.7, 0)).toBe(0);
    expect(grassReliefHeight(-9 - 2.7, 0)).toBe(0);
  });

  it('keeps grass out of the village clearing, including grass taches in the earth', () => {
    expect(grassReliefHeight(0, -6)).toBe(0);
    expect(grassReliefHeight(-4.2, -2.4)).toBe(0);
    expect(grassReliefHeight(1.4, 4.4)).toBe(0);
  });

  it('keeps grass off dirt even when the village floor is mottled', () => {
    for (const [x, z] of [
      [-1.6, -1.4],
      [1.8, -1.2],
      [-2.2, 0.8],
      [2.0, 0.6],
      [0.4, -2.4],
      [-4.2, -2.4],
      [4.6, -1.8],
      [-6.7, 0],
    ] as const) {
      const color = sampleValleyGroundLook(x, z);
      if (color[0] >= color[1]) {
        expect(grassReliefHeight(x, z)).toBe(0);
      }
    }
  });
});
