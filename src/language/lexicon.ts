import { ADJECTIVES, NOUNS, OTHERS, VERBS } from './neolithic';

export type Nature = 'noun' | 'verb' | 'adjective' | 'other';
export type Entry = { readonly word: string; readonly nature: Nature; readonly meanings: readonly string[] };

function read(nature: Nature, table: string): Entry[] {
  return table
    .split('\n')
    .filter((line) => line.trim() && !line.startsWith('#'))
    .map((line) => {
      const [, word, meanings] = /^(\S+)\s+(.+)$/.exec(line.trim())!;
      return { word: word!, nature, meanings: meanings!.split(',').map((meaning) => meaning.trim()) };
    });
}

export const LEXICON: readonly Entry[] = [
  ...read('noun', NOUNS),
  ...read('verb', VERBS),
  ...read('adjective', ADJECTIVES),
  ...read('other', OTHERS),
];
