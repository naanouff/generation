import { beforeEach, describe, expect, it } from 'vitest';
import { resetGroundWear, stampGroundWearSegment } from '../src/mocup/blockout/groundWear';
import {
  sampleValleyGroundLook,
  sampleValleyGroundWetLook,
  valleyGroundBlocksGrass,
  valleyGroundHoldsPuddle,
} from '../src/mocup/blockout/valleyGroundLook';
import { sampleRiverWaterHeight, sampleValleyElevation } from '../src/mocup/blockout/valleyElevation';
import { PALETTE } from '../src/mocup/palette';

const RUN = { deltaTime: 1 / 60, paused: false, pace: 1 };

describe('valley ground live look', () => {
  beforeEach(() => {
    resetGroundWear();
  });

  it('paints a meadow far from the camp as olive grass', () => {
    const [r, g, b] = sampleValleyGroundLook(18, 18);

    expect(g).toBeGreaterThan(r);
    expect(g).toBeGreaterThan(b);
  });

  it('starts with grass everywhere: no trace of a camp before anyone lived there', () => {
    for (const [x, z] of [[0, 0], [-4.2, -2.4], [4.6, -1.8], [1.4, 4.4], [2.8, 2.4]] as const) {
      const ground = sampleValleyGroundLook(x, z);
      expect(distance(ground, PALETTE.grass)).toBeLessThan(distance(ground, PALETTE.earth));
      expect(valleyGroundBlocksGrass(x, z)).toBe(false);
    }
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

  it('darkens the earth under the river and the banks up to the waterline', () => {
    const water = sampleRiverWaterHeight(-9, 0);
    const bed = sampleValleyElevation(-9, 0);
    const wetBankY = sampleValleyElevation(-9 + 2.2, 0);
    const dryBankY = sampleValleyElevation(-9 + 2.55, 0);
    const wetBed = sampleValleyGroundWetLook(-9, bed, 0);
    const wetBank = sampleValleyGroundWetLook(-9 + 2.2, wetBankY, 0);
    const dryBank = sampleValleyGroundWetLook(-9 + 2.55, dryBankY, 0);
    const dryLook = sampleValleyGroundLook(-9 + 2.55, 0);
    const meadow = sampleValleyGroundWetLook(18, sampleValleyElevation(18, 18), 18);

    expect(bed).toBeLessThan(water);
    expect(wetBankY).toBeLessThan(water);
    expect(dryBankY).toBeGreaterThan(water + 0.12);
    expect(luma(wetBed)).toBeLessThan(luma(sampleValleyGroundLook(-9, 0)) - 0.08);
    expect(luma(wetBank)).toBeLessThan(luma(dryBank) - 0.06);
    expect(dryBank).toEqual(dryLook);
    expect(meadow).toEqual(sampleValleyGroundLook(18, 18));
  });

  it('paints a worn passage as dark earth and blocks grass there', () => {
    for (let pass = 0; pass < 14; pass += 1) {
      stampGroundWearSegment(10, 8, 14, 8, RUN);
    }
    const path = sampleValleyGroundLook(12, 8);
    const meadow = sampleValleyGroundLook(12, 10.6);

    expect(path[0]).toBeGreaterThan(path[1]);
    expect(path[0]).toBeLessThan(PALETTE.earth[0]);
    expect(meadow[1]).toBeGreaterThan(meadow[0]);
    expect(valleyGroundBlocksGrass(12, 8)).toBe(true);
    expect(valleyGroundHoldsPuddle(12, 8)).toBe(true);
  });
});

function distance(
  a: readonly [number, number, number],
  b: readonly [number, number, number]
): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function luma(color: readonly [number, number, number]): number {
  return color[0] * 0.3 + color[1] * 0.5 + color[2] * 0.2;
}
