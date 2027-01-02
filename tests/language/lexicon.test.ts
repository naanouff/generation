import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { borrowed, isSayable, syllablesOf } from '../../src/language/alphabet';
import { readingsOf } from '../../src/language/frenchForms';
import { LEXICON } from '../../src/language/lexicon';
import { GRAMMAR, NAMES } from '../../src/language/neolithic';

describe('the words of the neolithic', () => {
  it('can all be said with the letters of the language', () => {
    expect([...LEXICON.map(({ word }) => word), ...NAMES, ...Object.values(GRAMMAR).slice(0, -1)].filter((word) => !isSayable(word))).toEqual([]);
  });

  it('never gives one word twice to the same nature, nor one meaning to two words', () => {
    const twice = (list: string[]) => list.filter((item, at) => list.indexOf(item) !== at);
    expect(twice(LEXICON.map(({ word, nature }) => `${nature} ${word}`))).toEqual([]);
    expect(twice(LEXICON.flatMap(({ nature, meanings }) => meanings.map((meaning) => `${nature} ${meaning}`)))).toEqual([]);
  });

  it('keeps the words of grammar for grammar', () => {
    const small: string[] = Object.values(GRAMMAR);
    expect(LEXICON.filter(({ word }) => small.includes(word))).toEqual([]);
  });

  it('are all in the page the author reads', () => {
    const page = readFileSync('documentation/gdd/langue.md', 'utf8');
    expect(LEXICON.filter(({ word, meanings }) => !page.includes(`| \`${word}\` | ${meanings.join(', ').replace('-que', ' que').replace('au-revoir', 'au revoir')} |`))).toEqual([]);
  });

  it('ends its words with a vowel, so that the plural is heard', () => {
    expect(LEXICON.filter(({ word }) => !/[aeiou]$/.test(word)).map(({ word }) => word)).toEqual(['kaman']);
  });
});

describe('the syllables', () => {
  it('cuts a word after its vowels, and keeps a closing n, l or r', () => {
    const cut = (word: string) => syllablesOf(word).map(({ onset, vowel, coda }) => onset + vowel + coda);
    expect(cut('tukali')).toEqual(['tu', 'ka', 'li']);
    expect(cut('pauma')).toEqual(['pa', 'u', 'ma']);
    expect(cut('surko')).toEqual(['sur', 'ko']);
    expect(cut('Awa')).toEqual(['a', 'wa']);
  });

  it('refuses a sound that does not exist', () => {
    expect(() => syllablesOf('fauma')).toThrow('fauma');
    expect(() => syllablesOf('kasta')).toThrow('sta');
  });

  it('bends any foreign word until it can be said', () => {
    expect(borrowed('château')).toBe('sato');
    for (const word of ['ordinateur', 'spectre', 'Jean', 'vélo', 'train', 'hydravion', 'strict', 'xylophone']) expect(isSayable(borrowed(word)), word).toBe(true);
  });
});

describe('the forms of French', () => {
  const first = (form: string) => readingsOf(form).map(({ lemma, tense, plural }) => [lemma, tense ?? (plural ? 'plural' : '')].join(' ').trim());
  it('finds a verb under its endings', () => {
    expect(first('meurt')).toEqual(['mourir now']);
    expect(first('mangeons')).toEqual(['manger now']);
    expect(first('protégera')).toEqual(['protéger future']);
    expect(first('appelle')).toEqual(['appeler now']);
    expect(first('viendront')).toEqual(['venir future']);
    expect(first('grandissait')).toEqual(['grandir past']);
  });

  it('finds a noun and an adjective under their endings', () => {
    expect(first('yeux')).toEqual(['œil plural']);
    expect(first('coeur')).toEqual(['cœur']);
    expect(first('animaux')).toEqual(['animal plural']);
    expect(first('vieille')).toEqual(['vieux']);
  });
});
