import { describe, expect, it } from 'vitest';
import { setShotDuration } from '../../src/cinematic/edit';
import { parseSequence, serializeSequence, type Sequence, type SoundCue } from '../../src/cinematic/sequence';
import {
  addSound,
  duplicateSound,
  fadeAt,
  moveSound,
  removeSound,
  snapTime,
  soundFileOf,
  soundPosition,
  soundRows,
  soundSpans,
  trimSound,
  updateSound,
} from '../../src/cinematic/sounds';
import { sequenceFixture } from './sequenceFixture';

/** Deux plans, de 4 et 6 secondes. */
const withSound = (at = 1, duration = 3): Sequence => addSound(sequenceFixture(), { file: 'hache.wav', duration, at }).sequence;
const only = (sequence: Sequence): SoundCue => {
  const spans = soundSpans(sequence);
  expect(spans).toHaveLength(1);
  return spans[0]!.cue;
};

describe('placing sounds', () => {
  it('starts a sound in the shot under that time, and lets it run over the next one', () => {
    const [span] = soundSpans(withSound(3));
    expect(span).toMatchObject({ shotIndex: 0, start: 3, end: 6, cue: { id: 's-1', t: 3, volume: 1, track: 'sfx' } });
  });

  it('sends a long file to the music, unless a track is chosen', () => {
    expect(only(withSound(0, 83)).track).toBe('music');
    expect(only(addSound(sequenceFixture(), { file: 'vent.ogg', duration: 83, at: 0, track: 'ambience' }).sequence).track).toBe('ambience');
  });

  it('moves a sound into another shot without changing it', () => {
    const moved = moveSound(withSound(), 's-1', 5.5);
    expect(moved.shots[0]!.sounds).toEqual([]);
    expect(moved.shots[1]!.sounds[0]).toMatchObject({ id: 's-1', t: 1.5, length: 3 });
    expect(soundSpans(moveSound(moved, 's-1', -2))[0]!.start).toBe(0);
  });

  it('puts the copy right after the original, under its own name', () => {
    const { sequence, id } = duplicateSound(withSound(), 's-1');
    expect(id).toBe('s-2');
    expect(soundSpans(sequence).map(({ start }) => start)).toEqual([1, 4]);
    expect(only(removeSound(sequence, 's-1')).id).toBe('s-2');
  });

  it('keeps a sound inside its shot when the shot gets shorter', () => {
    expect(only(setShotDuration(withSound(3), 0, 2)).t).toBe(2);
  });
});

describe('trimming sounds', () => {
  it('hides the beginning without sliding the rest', () => {
    const sequence = trimSound(withSound(), 's-1', 'start', 2, 3);
    expect(soundSpans(sequence)[0]).toMatchObject({ start: 2, end: 4, cue: { offset: 1, length: 2 } });
  });

  it('never goes past the file, except in a loop', () => {
    expect(only(trimSound(withSound(), 's-1', 'end', 9, 3)).length).toBe(3);
    expect(only(trimSound(withSound(), 's-1', 'start', 0, 3)).length).toBe(3);
    const looped = updateSound(withSound(), 's-1', { loop: true }, 3);
    expect(only(trimSound(looped, 's-1', 'end', 9, 3)).length).toBe(8);
    expect(only(trimSound(looped, 's-1', 'start', 0, 3))).toMatchObject({ offset: 2, length: 4 });
    expect(only(updateSound(trimSound(looped, 's-1', 'end', 9, 3), 's-1', { loop: false }, 3)).length).toBe(3);
  });
});

describe('reading sounds', () => {
  it('fades in and out, even when the fades are longer than the sound', () => {
    const cue = { ...only(withSound()), fadeIn: 1, fadeOut: 2 };
    expect([0, 0.5, 1, 2, 3, 3.1].map((into) => fadeAt(cue, into))).toEqual([0, 0.5, 1, 0.5, 0, 0]);
    expect(fadeAt({ ...cue, fadeIn: 9 }, 3)).toBe(1);
  });

  it('comes back to the start of the file in a loop', () => {
    const cue = { ...only(withSound()), offset: 2, loop: true };
    expect(soundPosition(cue, 2, 3)).toBe(1);
  });

  it('stacks the sounds that overlap', () => {
    const sequence = addSound(withSound(1), { file: 'pas.wav', duration: 1, at: 2 }).sequence;
    const more = addSound(sequence, { file: 'pas.wav', duration: 1, at: 4 }).sequence;
    expect(soundRows(soundSpans(more), 'sfx').map((row) => row.map(({ start }) => start))).toEqual([[1, 4], [2]]);
    expect(soundRows(soundSpans(more), 'music')).toEqual([[]]);
  });

  it('snaps to the nearest mark within reach', () => {
    expect(snapTime(3.9, [0, 4, 3.8], 0.2)).toBe(3.8 + 0);
    expect(snapTime(3.5, [0, 4], 0.2)).toBe(3.5);
  });
});

describe('sounds in the file', () => {
  it('reads back what it wrote, and says nothing of a silent shot', () => {
    const sequence = withSound();
    expect(parseSequence(JSON.parse(serializeSequence(sequence)))).toEqual({ ok: true, sequence });
    expect(serializeSequence(sequenceFixture())).not.toContain('sounds');
  });

  it('refuses a path, an unknown track, a wrong volume and a repeated name', () => {
    const wrong = (patch: object): boolean => {
      const raw = JSON.parse(serializeSequence(withSound()));
      Object.assign(raw.shots[0].sounds[0], patch);
      return !parseSequence(raw).ok;
    };
    expect(wrong({ volume: 0.5 })).toBe(false);
    for (const patch of [{ file: '../a.mp3' }, { file: 'a.exe' }, { track: 'voix' }, { volume: 3 }, { length: 0 }, { fadeIn: -1 }, { t: 5 }]) {
      expect(wrong(patch), JSON.stringify(patch)).toBe(true);
    }
    const twice = JSON.parse(serializeSequence(withSound()));
    twice.shots[1].sounds = twice.shots[0].sounds;
    expect(parseSequence(twice).ok).toBe(false);
  });

  it('cleans the name of an imported file', () => {
    expect(soundFileOf('FOOTSTEP Neige_01 (été).WAV')).toBe('footstep-neige-01-ete.wav');
    expect(soundFileOf('notes.txt')).toBeNull();
    expect(soundFileOf('.mp3')).toBeNull();
  });
});
