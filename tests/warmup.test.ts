import { describe, expect, it } from 'vitest';
import { createWarmup } from '../src/mocup/warmup';

const framesUntilDone = (seconds: (frame: number) => number, ready = (_frame: number) => true): number => {
  const warmup = createWarmup();
  for (let frame = 1; frame <= 1000; frame += 1) if (warmup.tick(ready(frame), seconds(frame))) return frame;
  return Number.POSITIVE_INFINITY;
};

describe('scene warmup', () => {
  it('never lifts the curtain while something is still loading', () => {
    expect(framesUntilDone(() => 0.016, () => false)).toBe(Number.POSITIVE_INFINITY);
    expect(framesUntilDone(() => 0.016, (frame) => frame > 200)).toBeGreaterThan(200);
  });

  it('waits for a run of smooth frames after the last hitch', () => {
    const steady = framesUntilDone(() => 0.016);
    expect(framesUntilDone((frame) => (frame === 10 ? 0.8 : 0.016))).toBe(steady + 10);
  });

  it('still opens the game on a slow machine', () => {
    expect(framesUntilDone(() => 0.3)).toBeLessThan(300);
  });
});
