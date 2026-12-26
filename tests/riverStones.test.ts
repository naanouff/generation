import { describe, expect, it } from 'vitest';
import { collectRiverStones, riverStoneModel } from '../src/mocup/blockout/riverStones';
import { sampleRiverHit } from '../src/mocup/blockout/valleyElevation';
import { bakeValley, sampleRiverWaterHeight, sampleValleyHeight } from '../src/mocup/blockout/valleyHeight';
import { RIVER } from '../src/mocup/layout';

describe('valley river stones', () => {
  it('places a few bank rocks and pebbles in the riverbed', () => {
    expect(riverStoneModel('stone').url).toBe('/models/r8-l3-rocher-rive.glb');
    expect(riverStoneModel('pebble').url).toBe('/models/r8-r2-cailloux.glb');

    const stones = collectRiverStones(bakeValley());
    expect(stones.length).toBeGreaterThanOrEqual(6);
    expect(stones.length).toBeLessThanOrEqual(16);
    expect(stones.some((stone) => stone.kind === 'stone')).toBe(true);
    expect(stones.some((stone) => stone.kind === 'pebble')).toBe(true);
  });

  it('keeps every river stone in the water, on the bed, below the banks', () => {
    const field = bakeValley();
    const stones = collectRiverStones(field);

    for (const stone of stones) {
      const hit = sampleRiverHit(stone.x, stone.z);
      const water = sampleRiverWaterHeight(stone.x, stone.z);
      const bed = sampleValleyHeight(field, stone.x, stone.z);

      expect(hit.dist).toBeLessThan(RIVER.waterHalfWidth - 0.15);
      expect(stone.y).toBeCloseTo(bed, 5);
      expect(stone.y).toBeLessThan(water);
    }
  });
});
