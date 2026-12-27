import { describe, expect, it } from 'vitest';
import { constructionFillHeight, siteGhostPose } from '../../src/gameView/siteGhost';

describe('construction ghost', () => {
  it('keeps a full ghost and raises a bottom-to-top fill mask with the build progress', () => {
    const start = siteGhostPose(0);
    const half = siteGhostPose(0.5);
    const done = siteGhostPose(1);
    expect(start.ghostVisible).toBe(true);
    expect(start.fill).toBeGreaterThan(0);
    expect(half.fill).toBeGreaterThan(start.fill);
    expect(done.fill).toBe(1);
    expect(siteGhostPose(null).ghostVisible).toBe(false);
    expect(constructionFillHeight(1, 3.6, 0)).toBe(1);
    expect(constructionFillHeight(1, 3.6, 0.5)).toBe(2.3);
    expect(constructionFillHeight(1, 3.6, 1)).toBe(3.6);
  });
});
