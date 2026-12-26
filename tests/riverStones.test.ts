import { describe, expect, it } from 'vitest';
import {
  collectRiverBendStones,
  collectRiverStones,
  riverBendStoneModel,
  riverStoneModel,
} from '../src/mocup/blockout/riverStones';
import { sampleRiverHit } from '../src/mocup/blockout/valleyElevation';
import { bakeValley, sampleRiverWaterHeight, sampleValleyHeight } from '../src/mocup/blockout/valleyHeight';
import { RIVER, RIVER_SPLINE } from '../src/mocup/layout';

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

  it('sets a large stone on the outside of each sharp river bend', () => {
    const field = bakeValley();
    const bends = collectRiverBendStones(field);
    const sharp = [
      RIVER_SPLINE[1],
      RIVER_SPLINE[3],
      RIVER_SPLINE[4],
    ];

    expect(riverBendStoneModel().url).toBe('/models/r8-r1-gros-bloc.glb');
    expect(bends).toHaveLength(3);
    expect(bends.every((stone) => stone.height > 0.52)).toBe(true);
    expect(Math.max(...bends.map((stone) => stone.height)) - Math.min(...bends.map((stone) => stone.height))).toBeGreaterThan(
      0.14
    );
    expect(Math.max(...bends.map((stone) => stone.yaw)) - Math.min(...bends.map((stone) => stone.yaw))).toBeGreaterThan(0.7);

    for (const bend of sharp) {
      const stone = bends.find((item) => Math.hypot(item.x - bend.x, item.z - bend.z) < 3.4);
      expect(stone).toBeDefined();
      if (!stone || !bend) continue;
      const hit = sampleRiverHit(stone.x, stone.z);
      expect(hit.dist).toBeGreaterThan(1.5);
      expect(hit.dist).toBeLessThan(RIVER.bankHalfWidth);
      expect(stone.y).toBeCloseTo(sampleValleyHeight(field, stone.x, stone.z), 5);
      expect(stone.y).toBeLessThan(sampleRiverWaterHeight(stone.x, stone.z) + 0.28);
    }
  });
});
