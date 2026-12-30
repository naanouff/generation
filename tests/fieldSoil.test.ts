import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/game/balance';
import { fieldSoilMesh, sownShare } from '../src/mocup/blockout/fieldSoil';
import { bakeValley, sampleValleyHeight } from '../src/mocup/blockout/valleyHeight';

const STRIDE = 20;
const spot = { x: 12, z: 6 };

describe('the ploughed soil of the field', () => {
  const field = bakeValley();
  const pointsOf = (share: number): number[][] => {
    const { vertices } = fieldSoilMesh(field, spot, share);
    return Array.from({ length: vertices.length / STRIDE }, (_, index) => [...vertices.slice(index * STRIDE, index * STRIDE + 10)]);
  };

  it('lies on the relief, inside the cleared land, with furrows a foot can cross', () => {
    const points = pointsOf(1);
    for (const [x, y, z] of points) {
      expect(Math.hypot(x! - spot.x, z! - spot.z)).toBeLessThan(BALANCE.clearedLandRadius);
      const lift = y! - sampleValleyHeight(field, x!, z!);
      expect(lift).toBeGreaterThan(-0.1);
      expect(lift).toBeLessThan(0.16);
    }
    expect(points.every((point) => point[8]! > 0.3)).toBe(true);
  });

  it('spreads from one side to the other as people sow', () => {
    const reach = (share: number): number => Math.max(...pointsOf(share).map((point) => point[2]!));
    expect(reach(0.25)).toBeLessThan(reach(0.5));
    expect(reach(0.5)).toBeCloseTo(spot.z, 0);
    const site = { id: 'f', kind: 'sown_field', position: spot, state: 'site' as const };
    expect(sownShare({ ...site, buildPoints: 0 })).toBe(0);
    expect(sownShare({ ...site, buildPoints: 1 })).toBe(0.5);
    expect(sownShare({ ...site, state: 'standing' })).toBe(1);
  });
});
