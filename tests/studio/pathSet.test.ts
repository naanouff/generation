import { describe, expect, it } from 'vitest';
import { CINEMATIC_SETS } from '../../src/cinematic/sets';
import { offTrail } from '../../src/cinematic/sets/path';
import { gridLine } from '../../src/cinematic/stage/islandMesh';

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

  it('leaves the walkers on the trail', () => {
    for (let x = -4; x <= 5.5; x += 0.25) for (const z of [-0.35, 0.1]) expect(offTrail(x, z), `${x}`).toBeLessThan(-0.2);
  });
});
