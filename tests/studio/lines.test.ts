import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LINES, spokenAt, subtitleAt } from '../../src/cinematic/lines';
import { parseSequence, type Sequence } from '../../src/cinematic/sequence';
import { addSound, duckAt, soundSpans, updateSound } from '../../src/cinematic/sounds';
import { translate } from '../../src/language/translate';
import { sequenceFixture } from './sequenceFixture';

const FILE = 'tor-un-autre-hiver.opus';
const line = LINES[FILE]!;
const placed = (at: number): Sequence => addSound(sequenceFixture(), { file: FILE, duration: line.duration, at, track: 'voice' }).sequence;
const [start, end] = line.letters[1]!;

describe('the lines of a cut scene', () => {
  it('say in the language what their subtitle says', () => {
    for (const { text, french } of Object.values(LINES)) expect(translate(french).text).toBe(text);
  });

  it('move the lips of who speaks, with the voice', () => {
    const sequence = placed(1);
    expect(spokenAt(sequence, 0.5)).toBeNull();
    const spoken = spokenAt(sequence, 1 + (start + end) / 2)!;
    expect(spoken.actor).toBe('tor');
    // « Surko » : sur le u, les lèvres sont rondes.
    expect(spoken.mouth.round).toBe(1);
    expect(spokenAt(sequence, 1 + line.duration + 1)).toBeNull();
  });

  it('stay written after the voice, long enough to be read, even in the next shot', () => {
    const sequence = placed(1);
    expect(subtitleAt(sequence, 0.9)).toBeNull();
    expect(subtitleAt(sequence, 1)?.french).toBe(line.french);
    expect(1 + line.duration + 1.5).toBeGreaterThan(sequence.shots[0]!.duration);
    expect(subtitleAt(sequence, 1 + line.duration + 1.5)?.french).toBe(line.french);
    expect(subtitleAt(sequence, 1 + line.duration + 2)).toBeNull();
  });

  it('keep the lips on the voice when its start is cut', () => {
    const cut = updateSound(placed(1), 's-1', { offset: 1, length: 1 });
    expect(spokenAt(cut, 1.3)!.mouth.open).toBeCloseTo(spokenAt(placed(1), 2.3)!.mouth.open);
  });

  it('make the music step back, and come back after', () => {
    const spans = soundSpans(placed(1));
    expect(duckAt(spans, 0.5)).toBe(1);
    expect(duckAt(spans, 2)).toBe(0.5);
    expect(duckAt(spans, 1 + line.duration + 0.35)).toBeCloseTo(0.75);
    expect(duckAt(soundSpans(updateSound(placed(1), 's-1', { volume: 0 })), 2)).toBe(1);
  });
});

describe('the sounds of the intro', () => {
  const parsed = parseSequence(JSON.parse(readFileSync('cinematics/intro.sequence.json', 'utf8')));
  if (!parsed.ok) throw new Error(parsed.error);
  const { sequence } = parsed;

  it('hold the two lines of Tor, each inside its shot', () => {
    const voices = sequence.shots.flatMap((shot) => shot.sounds.filter(({ track }) => track === 'voice').map((cue) => ({ shot, cue })));
    expect(voices.map(({ shot, cue }) => [shot.id, LINES[cue.file]?.actor])).toEqual([['intro-03', 'tor'], ['intro-08', 'tor']]);
    for (const { shot, cue } of voices) expect(cue.t + cue.length).toBeLessThanOrEqual(shot.duration);
  });

  it('keep the bank out of the public repository, and everything else in it', () => {
    expect(readFileSync('.gitignore', 'utf8')).toMatch(/^public\/sounds\/banque-\*\r?$/m);
    for (const { cue } of soundSpans(sequence)) {
      if (!cue.file.startsWith('banque-')) expect(() => readFileSync(`public/sounds/${cue.file}`), cue.file).not.toThrow();
    }
  });
});
