import { describe, expect, it } from 'vitest';
import { blinkAt, EXPRESSION_SECONDS, weightsBetween } from '../../src/avatar/acting';
import { faceWeights } from '../../src/avatar/face';

describe('acting', () => {
  it('blinks now and then, with the eyes open most of the time', () => {
    const lids = Array.from({ length: 3000 }, (_, index) => blinkAt(index / 100));
    expect(Math.max(...lids)).toBeGreaterThan(0.85);
    expect(lids.filter((lid) => lid === 0).length / lids.length).toBeGreaterThan(0.9);
  });

  it('leaves the old expression gently and ends exactly on the new one', () => {
    const sad = faceWeights({ mood: { sad: 1 }, blink: 0 });
    const to = { expression: 'happy', strength: 1 } as const;
    expect(weightsBetween(sad, to, 0)).toEqual(sad);
    expect(weightsBetween(sad, to, EXPRESSION_SECONDS)).toEqual(faceWeights({ mood: { happy: 1 }, blink: 0 }));
  });
});
