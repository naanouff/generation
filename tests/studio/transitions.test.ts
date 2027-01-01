import { describe, expect, it } from 'vitest';
import { setShotDuration, setShotEntry, setShotTitle } from '../../src/cinematic/edit';
import { parseSequence, serializeSequence, type Entry, type Sequence } from '../../src/cinematic/sequence';
import { shotToKeep, titleAt, veilAt } from '../../src/cinematic/transitions';
import { sequenceFixture } from './sequenceFixture';

/** La coupe entre les deux plans tombe à 4 s. */
const entering = (kind: Entry['kind'], duration: number, shot = 1): Sequence => setShotEntry(sequenceFixture(), shot, { kind, duration });
const reread = (sequence: Sequence) => parseSequence(JSON.parse(serializeSequence(sequence)));

describe('the way a shot comes in', () => {
  it('is a plain cut unless it says otherwise', () => {
    for (const time of [0, 3.9, 4, 4.1]) expect(veilAt(sequenceFixture(), time)).toBeNull();
    expect(setShotEntry(entering('black', 1), 1, null)).toEqual(sequenceFixture());
  });

  it('goes through black on both sides of the cut', () => {
    const sequence = entering('black', 1);
    expect(veilAt(sequence, 3.5)).toBeNull();
    expect(veilAt(sequence, 3.75)).toEqual({ kind: 'black', amount: 0.5 });
    expect(veilAt(sequence, 4)).toEqual({ kind: 'black', amount: 1 });
    expect(veilAt(sequence, 4.25)).toEqual({ kind: 'black', amount: 0.5 });
  });

  it('opens the whole scene from black', () => {
    expect(veilAt(entering('black', 2, 0), 0)).toEqual({ kind: 'black', amount: 1 });
    expect(veilAt(entering('black', 2, 0), 1)).toBeNull();
  });

  it('lets the last picture of the shot before fade away, kept just before the cut', () => {
    const sequence = entering('dissolve', 2);
    expect([3.8, 3.9, 4].map((time) => shotToKeep(sequence, time))).toEqual([null, 0, null]);
    expect(veilAt(sequence, 3.99)).toBeNull();
    expect(veilAt(sequence, 4)).toEqual({ kind: 'dissolve', amount: 1, from: 0 });
    expect(veilAt(sequence, 5)).toEqual({ kind: 'dissolve', amount: 0.5, from: 0 });
    expect(veilAt(sequence, 6)).toBeNull();
    // Rien ne précède le premier plan.
    expect(veilAt(entering('dissolve', 2, 0), 0)).toBeNull();
  });

  it('is saved with the shot, and refused when it makes no sense', () => {
    expect(reread(entering('white', 1.5))).toEqual({ ok: true, sequence: entering('white', 1.5) });
    for (const entry of [{ kind: 'wipe', duration: 1 }, { kind: 'black', duration: 0 }, { kind: 'black', duration: 9 }]) {
      expect(reread(entering(entry.kind as Entry['kind'], entry.duration)).ok, JSON.stringify(entry)).toBe(false);
    }
  });
});

describe('the title of the game', () => {
  const sequence = setShotTitle(sequenceFixture(), 1, 1);

  it('comes, holds, and leaves before the end of its shot', () => {
    const shot = sequence.shots[1]!;
    expect(titleAt(shot, 0.9)).toBeNull();
    expect([1, 5, 5.5, 6].map((local) => titleAt(shot, local))).toEqual([
      { into: 0, amount: 1 },
      { into: 4, amount: 1 },
      { into: 4.5, amount: 0.5 },
      { into: 5, amount: 0 },
    ]);
    expect(titleAt(sequence.shots[0]!, 2)).toBeNull();
  });

  it('is saved, and stays in its shot', () => {
    expect(reread(sequence)).toEqual({ ok: true, sequence });
    expect(reread(setShotTitle(sequence, 1, null))).toEqual({ ok: true, sequence: sequenceFixture() });
    expect(setShotDuration(sequence, 1, 0.5).shots[1]!.title).toBe(0.5);
  });
});
