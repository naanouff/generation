import { describe, expect, it } from 'vitest';
import { CINEMATIC_SETS } from '../../src/cinematic/sets';
import { offTrail } from '../../src/cinematic/sets/path';
import { PROP_GROUND_SINK } from '../../src/mocup/blockout/propModels';
import { gridLine } from '../../src/cinematic/stage/groundShape';

const clarity = ([r, g, b]: readonly [number, number, number]): number => 0.3 * r + 0.59 * g + 0.11 * b;

describe('the grounds seen from close up', () => {
  it('keeps the rows of every ground in order, tightest where the camera stands', () => {
    for (const { name, island } of Object.values(CINEMATIC_SETS)) {
      if (!island?.focus) continue;
      const line = gridLine(island.size, island.resolution, { at: island.focus.x, fine: island.focus.fine });
      for (let index = 1; index < line.length; index += 1) expect(line[index]!, name).toBeGreaterThan(line[index - 1]!);
      expect(island.focus.fine, name).toBeLessThan(1);
    }
  });

  it('cuts the trail from the field within a hand, even without colours', () => {
    const { paint, height } = CINEMATIC_SETS.path!.island!;
    for (let x = -3; x <= 3; x += 0.25) {
      let z = -0.6;
      while (offTrail(x, z) < 0) z -= 0.01;
      expect(clarity(paint(x, z + 0.08, 0)) - clarity(paint(x, z - 0.08, 0)), `${x}`).toBeGreaterThan(0.2);
      expect(height(x, z - 0.15) - height(x, z + 0.05), `${x}`).toBeGreaterThan(0.05);
    }
  });

  it('lets every pebble stand out of the ground, and every plant grow off the trail', () => {
    const near = CINEMATIC_SETS.path!.scenery!.forest!.filter(({ z }) => z > -5);
    const stones = near.filter(({ model }) => model === 'boulder' || model === 'bankRock');
    const plants = near.filter((prop) => !stones.includes(prop));
    expect(stones.length).toBeGreaterThan(200);
    for (const { height, lift } of stones) expect(height + lift! - PROP_GROUND_SINK).toBeGreaterThan(height / 2);
    for (const { x, z } of stones) expect(offTrail(x, z)).toBeLessThan(0);
    expect(new Set(plants.map(({ model }) => model)).size).toBeGreaterThanOrEqual(3);
    for (const { x, z } of plants) expect(offTrail(x, z)).toBeGreaterThan(0);
  });

  it('keeps nothing but grass against the sky, as in the sketch', () => {
    const { island, scenery } = CINEMATIC_SETS.path!;
    const heights = [...island!.props, ...scenery!.forest!].map(({ height }) => height);
    expect(Math.max(...heights)).toBeLessThan(0.7);
  });

  it('leaves the walkers on the trail', () => {
    for (let x = -4; x <= 5.5; x += 0.25) for (const z of [-0.35, 0.1]) expect(offTrail(x, z), `${x}`).toBeLessThan(-0.2);
  });
});
