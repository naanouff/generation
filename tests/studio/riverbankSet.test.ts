import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fishAt, LEAP_SECONDS, splashesAt } from '../../src/cinematic/fish';
import { parseSequence } from '../../src/cinematic/sequence';
import { cinematicSet, setGroundAt } from '../../src/cinematic/sets';
import { PEBBLES, WATER, wet } from '../../src/cinematic/sets/riverbank';
import { STRIKES, stonePlay } from '../../src/cinematic/stage/stonePlay';

function eighthShot() {
  const parsed = parseSequence(JSON.parse(readFileSync('cinematics/intro.sequence.json', 'utf8')));
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.sequence.shots[7]!;
}

const set = cinematicSet('riverbank')!;
const { fish } = set.scenery!.shoal!;
const FRAME = 1 / 60;
const FRAMES = Array.from({ length: 11 * 60 }, (_, index) => (index + 1) * FRAME);

describe('the riverbank of shot 8', () => {
  it('keeps Awa and Tor on dry ground, Tor close to the water', () => {
    const { set: name, actors } = eighthShot();
    expect(name).toBe('riverbank');
    for (const keys of Object.values(actors)) for (const { x, z } of keys) expect(wet(x, z)).toBeLessThan(0);
    const tor = actors.tor![0]!;
    expect(wet(tor.x, tor.z)).toBeGreaterThan(-1.5);
  });

  it('keeps the fish in the water and off its bed, leaps included', () => {
    for (const one of fish) {
      for (const time of FRAMES) {
        const { x, z } = fishAt(one, time);
        expect(wet(x, z), `${one.x} at ${time}`).toBeGreaterThan(0.2);
        expect(setGroundAt(set, x, z)).toBeLessThan(WATER - one.depth);
      }
    }
  });

  it('moves the fish without a jump in the picture, and splashes when one leaves the water and when it falls back', () => {
    const leaping = fish.filter(({ leap }) => leap);
    expect(leaping).toHaveLength(2);
    for (const one of leaping) {
      for (const time of FRAMES) {
        const [before, after] = [fishAt(one, time - FRAME), fishAt(one, time)];
        expect(Math.hypot(after.x - before.x, after.z - before.z, after.rise - before.rise), `${time}`).toBeLessThan(0.08);
      }
      expect(splashesAt(one, one.leap!.t)).toHaveLength(0);
      expect(splashesAt(one, one.leap!.t + LEAP_SECONDS)).toHaveLength(2);
    }
  });

  it('lays pebbles on both sides of the edge', () => {
    expect(PEBBLES.filter(({ x, z }) => wet(x, z) < 0).length).toBeGreaterThan(300);
    expect(PEBBLES.filter(({ x, z }) => wet(x, z) > 0).length).toBeGreaterThan(300);
  });
});

describe('shaping a stone', () => {
  it('raises the hammer, then meets the pebble at each strike', () => {
    for (const hit of STRIKES) {
      expect(stonePlay(hit).gap).toBeCloseTo(0, 5);
      expect(stonePlay(hit - 0.12).gap).toBeGreaterThan(0.2);
    }
  });

  it('falls fast and never jumps', () => {
    for (const time of FRAMES) {
      const [before, after] = [stonePlay(time - FRAME), stonePlay(time)];
      expect(Math.abs(after.gap - before.gap), `${time}`).toBeLessThan(0.075);
      expect(Math.abs(after.study - before.study), `${time}`).toBeLessThan(0.06);
      expect(Math.abs(after.lowered - before.lowered), `${time}`).toBeLessThan(0.06);
    }
  });

  it('forgets the stone when the fish leaps', () => {
    const first = Math.min(...fish.flatMap(({ leap }) => leap?.t ?? []));
    expect(stonePlay(first - 0.5).study).toBe(1);
    expect(stonePlay(first + 1).study).toBe(0);
  });
});
