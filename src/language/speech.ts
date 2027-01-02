import { syllablesOf, type Letter } from './alphabet';

/** Un son, et le moment où il se dit, en secondes. `null` : un silence. */
export type Sound = { readonly letter: Letter | null; readonly start: number; readonly end: number };
export type SpokenSyllable = {
  readonly text: string;
  /** La voix appuie sur la première syllabe des mots longs. */
  readonly stressed: boolean;
  readonly start: number;
  readonly end: number;
};
export type SpokenWord = { readonly text: string; readonly syllables: readonly SpokenSyllable[] };
export type Speech = {
  readonly words: readonly SpokenWord[];
  readonly sounds: readonly Sound[];
  readonly duration: number;
};

/** La durée d’un son dit posément, en secondes. */
const SECONDS: Readonly<Record<Letter, number>> = {
  a: 0.14, e: 0.13, i: 0.12, o: 0.13, u: 0.13,
  p: 0.1, t: 0.08, k: 0.09, m: 0.1, n: 0.08, l: 0.08, r: 0.07, s: 0.11, w: 0.08,
};
const STRESS = 1.35;
/** La dernière voyelle avant un silence traîne. */
const LAST = 1.5;
const COMMA = 0.28;
const STOP = 0.5;
const WORD_GAP = 0.03;

/** Du texte de la langue aux sons, chacun à son moment. `speed` : 1 est posé, 2 deux fois plus vite. */
export function speechOf(text: string, speed = 1): Speech {
  const pieces = text.match(/\p{L}+|[.!?…,;:]/gu) ?? [];
  const words: SpokenWord[] = [];
  const sounds: Sound[] = [];
  let now = 0;
  const say = (letter: Letter | null, seconds: number): void => {
    sounds.push({ letter, start: now, end: now + seconds / speed });
    now += seconds / speed;
  };
  pieces.forEach((piece, at) => {
    const next = pieces[at + 1];
    if (/[^\p{L}]/u.test(piece)) {
      if (next && words.length > 0) say(null, /[,;:]/.test(piece) ? COMMA : STOP);
      return;
    }
    const cut = syllablesOf(piece);
    const syllables = cut.map(({ onset, vowel, coda }, place): SpokenSyllable => {
      const start = now;
      const stressed = place === 0 && cut.length > 1;
      const last = place === cut.length - 1 && (!next || /[^\p{L}]/u.test(next));
      if (onset) say(onset, SECONDS[onset]);
      say(vowel, SECONDS[vowel] * (stressed ? STRESS : 1) * (last ? LAST : 1));
      if (coda) say(coda, SECONDS[coda]);
      return { text: onset + vowel + coda, stressed, start, end: now };
    });
    words.push({ text: piece, syllables });
    if (next && /\p{L}/u.test(next)) now += WORD_GAP / speed;
  });
  return { words, sounds, duration: now };
}

/** Un silence plus court que cela n’est qu’un passage d’un mot à l’autre. */
const HUSH = 0.12;

/** La même phrase, aux moments d’une vraie voix. `moments` : le début et la fin de chaque lettre, dans l’ordre. */
export function retimed({ words, sounds }: Speech, moments: readonly (readonly [number, number])[], duration: number): Speech {
  const letters = sounds.filter(({ letter }) => letter !== null);
  if (letters.length !== moments.length) throw new Error(`La voix a dit ${moments.length} sons au lieu de ${letters.length}.`);
  const heard = letters.flatMap(({ letter }, at): Sound[] => {
    const [start, end] = moments[at]!;
    const before = moments[at - 1]?.[1] ?? start;
    return [...(start - before > HUSH ? [{ letter: null, start: before, end: start }] : []), { letter, start, end }];
  });
  let next = 0;
  const syllables = (held: readonly SpokenSyllable[]): SpokenSyllable[] =>
    held.map((syllable) => {
      const first = next;
      next += syllable.text.length;
      return { ...syllable, start: moments[first]![0], end: moments[next - 1]![1] };
    });
  return { words: words.map((word) => ({ ...word, syllables: syllables(word.syllables) })), sounds: heard, duration };
}

/** L’écriture des sons, comme dans un dictionnaire : /ˈtu.ka.li/. Chaque lettre est déjà son signe. */
export function phoneticsOf({ words }: Speech): string {
  const written = words.map(({ syllables }) => syllables.map(({ text, stressed }) => (stressed ? 'ˈ' : '') + text).join('.'));
  return written.length > 0 ? `/${written.join(' ')}/` : '';
}
