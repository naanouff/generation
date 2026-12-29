import { describe, expect, it, vi } from 'vitest';
import {
  GROUND_WEAR_DISK,
  resetGroundWear,
  stampGroundWearSegment,
} from '../src/mocup/blockout/groundWear';
import { collectMeadowScatter, liveMeadowScatter } from '../src/mocup/blockout/meadowScatter';
import { sampleValleyGroundLook } from '../src/mocup/blockout/valleyGroundLook';
import { bakeValley } from '../src/mocup/blockout/valleyHeight';

vi.mock('../src/mocup/blockout/valleyGroundLook', async (load) => {
  const actual = await load<typeof import('../src/mocup/blockout/valleyGroundLook')>();
  return { ...actual, sampleValleyGroundLook: vi.fn(actual.sampleValleyGroundLook) };
});

describe('meadow scatter wear refresh', () => {
  it('hides worn props from the wear grid without repainting the ground on the CPU', () => {
    resetGroundWear();
    const placed = collectMeadowScatter(bakeValley());
    const target = placed.find((instance) => {
      const radius = Math.hypot(instance.x, instance.z);
      return radius > 10 && radius < GROUND_WEAR_DISK - 2;
    })!;
    for (let pass = 0; pass < 14; pass += 1) {
      stampGroundWearSegment(target.x - 2, target.z, target.x + 2, target.z, {
        deltaTime: 1 / 60,
        paused: false,
        pace: 1,
      });
    }
    vi.mocked(sampleValleyGroundLook).mockClear();

    const live = liveMeadowScatter(placed);

    expect(live).not.toContain(target);
    expect(sampleValleyGroundLook).not.toHaveBeenCalled();
  });
});
