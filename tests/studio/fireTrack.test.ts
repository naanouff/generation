import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { removeFireKey, setFire, setShotDuration } from '../../src/cinematic/edit';
import { evaluateFire, fireSpan, twinkle } from '../../src/cinematic/fireTrack';
import { NEUTRAL_LOOK } from '../../src/cinematic/look';
import { parseSequence, serializeSequence } from '../../src/cinematic/sequence';
import { emberParams } from '../../src/cinematic/stage/picture';
import { sequenceFixture } from './sequenceFixture';

describe('the life of the tison', () => {
  it('burns well without keys, and passes smoothly from one key to the next', () => {
    expect(evaluateFire([], 3)).toBe(1);
    const keys = [{ t: 1, strength: 1 }, { t: 3, strength: 0.2 }];
    expect([0, 1, 2, 3, 9].map((t) => evaluateFire(keys, t))).toEqual([1, 1, expect.closeTo(0.6), 0.2, 0.2]);
  });

  it('keeps a red spot until it is dead', () => {
    expect(fireSpan(1)).toBe(1);
    expect(fireSpan(0.05)).toBeGreaterThan(0.2);
    expect(fireSpan(0)).toBe(0);
    const [, , , air, , , , , reach, , fire] = emberParams([{ at: [0, 0, 0], width: 1 }], { ...NEUTRAL_LOOK, ember: 1 }, 0, 0);
    expect([air, reach, fire]).toEqual([0, 0, 0]);
  });

  it('twinkles without rhythm, never brighter than its strength, and never once dead', () => {
    const film = (strength: number) => Array.from({ length: 480 }, (_, frame) => twinkle(strength, frame / 60) / strength);
    const [strong, weak] = [film(1), film(0.2)];
    for (const lights of [strong, weak]) expect(Math.max(...lights)).toBeLessThanOrEqual(1);
    expect(Math.min(...strong)).toBeGreaterThan(0.65);
    expect(Math.max(...strong) - Math.min(...strong)).toBeGreaterThan(0.2);
    expect(Math.min(...weak)).toBeLessThan(Math.min(...strong));
    expect(twinkle(0, 1.3)).toBe(0);
  });

  it('is set at the playhead, follows its shot and is read back whole', () => {
    expect(serializeSequence(sequenceFixture())).not.toContain('fire');
    let sequence = setFire(setFire(sequenceFixture(), 1, 0, 1), 1, 5, 0.3);
    sequence = setFire(sequence, 1, 5, 0.1);
    expect(sequence.shots[1]!.fire).toEqual([{ t: 0, strength: 1 }, { t: 5, strength: 0.1 }]);
    expect(parseSequence(JSON.parse(serializeSequence(sequence)))).toEqual({ ok: true, sequence });
    expect(setShotDuration(sequence, 1, 2).shots[1]!.fire.at(-1)!.t).toBe(2);
    expect(removeFireKey(sequence, 1, 0).shots[1]!.fire).toHaveLength(1);
    expect(parseSequence(JSON.parse(serializeSequence(sequence).replace('"strength": 0.1', '"strength": 3'))).ok).toBe(false);
  });

  it('dies down in the descent, so that the halt has to save it', () => {
    const parsed = parseSequence(JSON.parse(readFileSync('cinematics/intro.sequence.json', 'utf8')));
    if (!parsed.ok) throw new Error(parsed.error);
    const [descent, halt] = parsed.sequence.shots.slice(3, 5);
    const end = evaluateFire(descent!.fire, descent!.duration);
    expect(evaluateFire(descent!.fire, 0)).toBe(1);
    expect(end).toBeLessThan(0.2);
    expect(evaluateFire(halt!.fire, 0)).toBeCloseTo(end);
    expect(evaluateFire(halt!.fire, halt!.duration)).toBe(1);
  });
});
