import { describe, expect, it } from 'vitest';
import { seasonStart, type Season } from '../../src/game/clock';
import { ownShare, seasonLookAt, type SeasonLook } from '../../src/gameView/seasonLook';

describe('the look of the seasons', () => {
  it('gives each season its own face', () => {
    expect(seasonLookAt(2, 12)).toEqual({ autumn: 0, leaves: 1, bloom: 1, snow: 0, ice: 0, spring: 0 });
    const autumn = seasonLookAt(10, 12);
    expect(autumn.autumn).toBe(1);
    expect(autumn.leaves).toBe(1);
    expect(autumn.snow).toBe(0);
    const winter = seasonLookAt(20, 12);
    expect(winter).toMatchObject({ leaves: 0, bloom: 0, snow: 1, ice: 1 });
    const spring = seasonLookAt(28, 12);
    expect(spring).toEqual({ autumn: 0, leaves: 1, bloom: 1, snow: 0, ice: 0, spring: 1 });
  });

  it('never jumps from one hour to the next', () => {
    let last = seasonLookAt(1, 0);
    for (let hour = 1; hour < 80 * 24; hour += 1) {
      const next = seasonLookAt(1 + Math.floor(hour / 24), hour % 24);
      for (const key of Object.keys(next) as Array<keyof SeasonLook>) {
        expect(Math.abs(next[key] - last[key]), `${key} ${hour}`).toBeLessThan(0.12);
      }
      last = next;
    }
  });

  it('bares the trees before the snow settles, and holds the ice as long as people walk on it', () => {
    expect(seasonLookAt(15, 6).leaves).toBeLessThan(0.05);
    expect(seasonLookAt(15, 6).snow).toBe(0);
    expect(seasonLookAt(16, 0).ice).toBe(1);
    expect(seasonLookAt(25, 23).ice).toBe(1);
  });

  it('turns through the same faces every year', () => {
    for (const year of [2, 3, 4]) {
      const at = (season: Season, into: number) => seasonLookAt(seasonStart(year, season)! + into, 12);
      expect(at('spring', 3)).toEqual({ autumn: 0, leaves: 1, bloom: 1, snow: 0, ice: 0, spring: 1 });
      expect(at('lateSummer', 2)).toEqual({ autumn: 0, leaves: 1, bloom: 1, snow: 0, ice: 0, spring: 0 });
      expect(at('autumn', 1).autumn).toBeGreaterThan(0.2);
      expect(at('winter', 3)).toMatchObject({ leaves: 0, bloom: 0, snow: 1, ice: 1 });
    }
  });

  it('lets each tree shed at its own time, all bare and all leafy at the ends', () => {
    expect(ownShare(0.5, 0)).toBeGreaterThan(ownShare(0.5, 1));
    for (const own of [0, 0.5, 1]) {
      expect(ownShare(0, own)).toBe(0);
      expect(ownShare(1, own)).toBe(1);
    }
  });
});
