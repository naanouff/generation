import { describe, expect, it } from 'vitest';
import { AFTER, mouthAt, mouthTrack, speakOver } from '../../src/avatar/mouth';
import { FACE_CONTROLS, faceWeights } from '../../src/avatar/face';
import { phoneticsOf, retimed, speechOf } from '../../src/language/speech';
import { translate } from '../../src/language/translate';

describe('from the text of the language to its sounds', () => {
  it('writes the syllables, and the one the voice leans on', () => {
    expect(phoneticsOf(speechOf('Surko olta ino, e min muna uli.'))).toBe('/ˈsur.ko ˈol.ta ˈi.no e min ˈmu.na ˈu.li/');
    expect(phoneticsOf(speechOf(''))).toBe('');
  });

  it('gives each sound its moment, one after the other', () => {
    const { sounds, duration } = speechOf('Tukali, pauma.');
    expect(sounds.map(({ letter }) => letter ?? '_').join('')).toBe('tukali_pauma');
    for (const [at, sound] of sounds.entries()) if (at) expect(sound.start).toBeGreaterThanOrEqual(sounds[at - 1]!.end - 1e-9);
    expect(sounds.at(-1)!.end).toBeCloseTo(duration);
  });

  it('says it twice as fast in half the time', () => {
    expect(speechOf('Karu e kora.', 2).duration).toBeCloseTo(speechOf('Karu e kora.').duration / 2);
  });
});

describe('a sentence said by a real voice', () => {
  const plain = speechOf('Karu, e.');
  const moments = [[0.2, 0.3], [0.3, 0.5], [0.5, 0.55], [0.55, 0.7], [1.2, 1.4]] as const;

  it('takes the moments of the voice, with its silences', () => {
    const { sounds, words, duration } = retimed(plain, moments, 1.6);
    expect(sounds.map(({ letter }) => letter ?? '_').join('')).toBe('karu_e');
    expect(sounds[4]).toEqual({ letter: null, start: 0.7, end: 1.2 });
    expect(words[0]!.syllables.map(({ text, start, end }) => [text, start, end])).toEqual([['ka', 0.2, 0.5], ['ru', 0.5, 0.7]]);
    expect(duration).toBe(1.6);
  });

  it('refuses a voice that said something else', () => {
    expect(() => retimed(plain, moments.slice(1), 1.6)).toThrow('4');
  });
});

describe('from the sounds to the mouth', () => {
  const speech = speechOf('Pauma, mopa timo.');
  const track = mouthTrack(speech);
  const during = (letter: string) => speech.sounds.filter((sound) => sound.letter === letter).map(({ start, end }) => mouthAt(track, (start + end) / 2));

  it('closes the lips on every m and p, at any speed', () => {
    for (const speed of [0.5, 1, 2]) {
      const fast = speechOf('Pauma, mopa timo.', speed);
      const keys = mouthTrack(fast);
      for (const { letter, start, end } of fast.sounds) if (letter === 'm' || letter === 'p') expect(mouthAt(keys, (start + end) / 2).open).toBeCloseTo(0);
    }
  });

  it('gives each vowel its own mouth', () => {
    const [a, o, u, i] = ['a', 'o', 'u', 'i'].map((letter) => during(letter)[0]!);
    expect(a!.open).toBeGreaterThan(o!.open);
    expect(u!.round).toBeGreaterThan(0.9);
    expect(i!.wide).toBeGreaterThan(0.9);
    expect(a!.round).toBe(0);
  });

  it('is at rest before and after', () => {
    for (const t of [-1, speech.duration + AFTER, 100]) expect(mouthAt(track, t)).toEqual({ open: 0, round: 0, wide: 0, tongue: 0, share: 0 });
    expect(mouthAt(mouthTrack(speechOf('')), 0).open).toBe(0);
  });

  it('never jumps from one image to the next', () => {
    const long = mouthTrack(speechOf(translate('Il y a de l’eau, du bois et de la pierre. On s’arrête ici.').text));
    for (let t = -0.2; t < 5; t += 1 / 60) expect(Math.abs(mouthAt(long, t + 1 / 60).open - mouthAt(long, t).open)).toBeLessThan(0.3);
  });

  it('takes the mouth and leaves the brows to the feeling', () => {
    const at = (weights: number[], control: (typeof FACE_CONTROLS)[number]) => weights[FACE_CONTROLS.indexOf(control)]!;
    const surprised = faceWeights({ mood: { surprised: 1 }, blink: 0 });
    const closed = speakOver(surprised, during('m')[0]!);
    expect(at(closed, 'jawOpen')).toBeCloseTo(0);
    expect(at(closed, 'browsUp')).toBe(at(surprised, 'browsUp'));
    expect(speakOver(surprised, mouthAt(track, -1))).toEqual(surprised);
  });

  it('opens less for a low voice', () => {
    const rest = faceWeights({ mood: {}, blink: 0 });
    const jaw = FACE_CONTROLS.indexOf('jawOpen');
    expect(speakOver(rest, during('a')[0]!, 0.5)[jaw]).toBeCloseTo(speakOver(rest, during('a')[0]!)[jaw]! / 2);
  });
});
