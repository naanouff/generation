import { describe, expect, it } from 'vitest';
import { BLOWS, DROPPED } from '../../src/cinematic/stage/emberPlay';
import { burstsAt, MOST_GRAINS } from '../../src/cinematic/stage/shotBursts';
import { STRIKES } from '../../src/cinematic/stage/stonePlay';
import { grainsAt, IMPACT_SECONDS } from '../../src/impacts/grains';

const PLAYS = ['Shaping_Stone', 'Blowing_Ember', 'Feeding_Ember'];
const TIMES = Array.from({ length: 220 }, (_, index) => index * 0.05);

/** When each burst of a gesture starts. */
function startsOf(play: string): number[] {
  const starts = new Set(TIMES.flatMap((time) => burstsAt(play, time).map(({ at }) => at)));
  return [...starts].sort((a, b) => a - b);
}

describe('bursts of the intro', () => {
  it('throws chips at each strike on the stone, and only then', () => {
    expect(startsOf('Shaping_Stone')).toEqual([...STRIKES]);
  });

  it('lifts ashes during each of the three blows, and only then', () => {
    const starts = startsOf('Blowing_Ember');
    for (const { from, to } of BLOWS) expect(starts.some((at) => at >= from && at < to)).toBe(true);
    for (const at of starts) expect(BLOWS.some(({ from, to }) => at >= from && at < to)).toBe(true);
  });

  it('throws sparks for each twig dropped in the basket', () => {
    const starts = startsOf('Feeding_Ember');
    expect(starts).toHaveLength(DROPPED.length);
    DROPPED.forEach(({ from, to }, index) => {
      expect(starts[index]).toBeGreaterThanOrEqual(from);
      expect(starts[index]).toBeLessThan(to);
    });
  });

  it('shows nothing before the gesture, nor once it has settled, nor for another gesture', () => {
    for (const play of PLAYS) {
      const starts = startsOf(play);
      expect(burstsAt(play, starts[0]! - 0.01)).toEqual([]);
      expect(burstsAt(play, starts.at(-1)! + IMPACT_SECONDS + 0.01)).toEqual([]);
    }
    expect(burstsAt('Walking', 1.2)).toEqual([]);
  });

  it('never throws more grains than the pool can show, even with both actors at the ember', () => {
    const countAt = (play: string, time: number): number =>
      burstsAt(play, time).reduce((sum, { gesture, strength, seed, age }) => sum + grainsAt({ gesture, strength, seed, x: 0, y: 1, z: 0, ground: 0, toward: { x: 0, z: 1 } }, age).length, 0);
    for (const time of TIMES) expect(PLAYS.reduce((sum, play) => sum + countAt(play, time), 0)).toBeLessThanOrEqual(MOST_GRAINS);
  });
});
