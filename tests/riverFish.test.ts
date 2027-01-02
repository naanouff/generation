import { describe, expect, it } from 'vitest';
import { RIVER, RIVER_FORD } from '../src/mocup/layout';
import { FISH_DEPTH, FISH_LENGTH, fishSwim, RIVER_FISH_COUNT } from '../src/mocup/blockout/riverFish';
import { sampleRiverHit, sampleRiverWaterHeight } from '../src/mocup/blockout/valleyElevation';
import { bakeValley, sampleValleyHeight } from '../src/mocup/blockout/valleyHeight';

const fish = Array.from({ length: RIVER_FISH_COUNT }, (_, index) => index);
const moments = Array.from({ length: 200 }, (_, step) => step * 1.7);

describe('river fish', () => {
  it('stay in deep water, away from the banks and from the ford', () => {
    const field = bakeValley();
    for (const index of fish) {
      for (const seconds of moments) {
        const { x, z } = fishSwim(index, seconds);
        expect(sampleRiverHit(x, z).dist).toBeLessThan(RIVER.waterHalfWidth - FISH_LENGTH * 1.2);
        expect(Math.hypot(x - RIVER_FORD.x, z - RIVER_FORD.z)).toBeGreaterThan(RIVER_FORD.halfLength + 0.5);
        expect(sampleRiverWaterHeight(x, z) - FISH_DEPTH - 0.15).toBeGreaterThan(sampleValleyHeight(field, x, z) - 0.02);
      }
    }
  });

  it('swim nose first, without a jump or a sudden turn', () => {
    for (const index of fish) {
      let before = fishSwim(index, 0);
      for (let seconds = 0.1; seconds < 60; seconds += 0.1) {
        const now = fishSwim(index, seconds);
        expect(Math.hypot(now.x - before.x, now.z - before.z)).toBeLessThan(0.12);
        expect(Math.abs(Math.atan2(Math.sin(now.yaw - before.yaw), Math.cos(now.yaw - before.yaw)))).toBeLessThan(0.25);
        before = now;
      }
    }
  });

  it('leap out of the water now and then, nose up first, and fall back in', () => {
    for (const index of fish) {
      const frames = Array.from({ length: 1200 }, (_, step) => fishSwim(index, step * 0.05));
      const out = frames.filter(({ rise }) => rise > 0);
      expect(Math.max(...out.map(({ rise }) => rise))).toBeGreaterThan(FISH_DEPTH + 0.3);
      expect(out.length).toBeLessThan(frames.length / 12);
      const start = frames.findIndex(({ rise }, at) => at > 0 && rise > 0 && frames[at - 1]!.rise === 0);
      expect(frames[start]!.pitch).toBeGreaterThan(0.5);
    }
  });

  it('are spread along the river, each in a corner of its own', () => {
    for (const seconds of moments) {
      const places = fish.map((index) => fishSwim(index, seconds));
      places.forEach((one, index) => {
        for (const other of places.slice(index + 1)) expect(Math.hypot(one.x - other.x, one.z - other.z)).toBeGreaterThan(FISH_LENGTH);
      });
    }
  });
});
