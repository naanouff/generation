/**
 * L’alphabet de la langue de la montagne. Une lettre donne un son, toujours le même, et chaque son se lit sur la bouche.
 * `m` et `p` ferment les lèvres. `f` et `v` n’existent pas encore : ils viendront avec une ère plus tardive.
 */
export const VOWELS = ['a', 'e', 'i', 'o', 'u'] as const;
export const CONSONANTS = ['p', 't', 'k', 'm', 'n', 'l', 'r', 's', 'w'] as const;
/** Les seules consonnes qui peuvent finir une syllabe. */
export const CLOSING = ['n', 'l', 'r'] as const;

export type Vowel = (typeof VOWELS)[number];
export type Consonant = (typeof CONSONANTS)[number];
export type Letter = Vowel | Consonant;

export type Syllable = { readonly onset: Consonant | ''; readonly vowel: Vowel; readonly coda: (typeof CLOSING)[number] | '' };

const SYLLABLE = new RegExp(`([${CONSONANTS.join('')}]?)([${VOWELS.join('')}])([${CLOSING.join('')}](?![${VOWELS.join('')}]))?`, 'y');

/** Coupe un mot de la langue en syllabes : une consonne, une voyelle, et parfois `n`, `l` ou `r` pour finir. */
export function syllablesOf(word: string): Syllable[] {
  const letters = word.toLowerCase();
  const found: Syllable[] = [];
  SYLLABLE.lastIndex = 0;
  while (SYLLABLE.lastIndex < letters.length) {
    const at = SYLLABLE.lastIndex;
    const match = SYLLABLE.exec(letters);
    if (!match) throw new Error(`« ${word} » ne se dit pas dans la langue, à partir de « ${letters.slice(at)} ».`);
    found.push({ onset: match[1] ?? '', vowel: match[2], coda: match[3] ?? '' } as Syllable);
  }
  return found;
}

export function isSayable(word: string): boolean {
  try {
    return syllablesOf(word).length > 0;
  } catch {
    return false;
  }
}

/** Du son français vers le plus proche de la langue. L’ordre compte : les groupes d’abord. */
const NEAREST: readonly [RegExp, string][] = [
  [/œ|oe/g, 'e'],
  [/e?aux?/g, 'o'],
  [/oux?/g, 'u'],
  [/oi/g, 'wa'],
  [/ai|ei/g, 'e'],
  [/eu/g, 'e'],
  [/ph/g, 'p'],
  [/ch|ç/g, 's'],
  [/gn/g, 'ni'],
  [/qu/g, 'k'],
  [/g(?=[eiy])|j|z|x/g, 's'],
  [/c(?=[eiy])/g, 's'],
  [/[cqg]/g, 'k'],
  [/[bf]/g, 'p'],
  [/d/g, 't'],
  [/v/g, 'w'],
  [/y/g, 'i'],
  [/h/g, ''],
];

/** Plie un mot étranger aux sons de la langue : une voyelle s’ajoute là où la bouche ne saurait pas passer. */
export function borrowed(french: string): string {
  let word = french.toLowerCase().replace(/[éèêë]/g, 'e');
  for (const [from, to] of NEAREST) word = word.replace(from, to);
  word = word
    .normalize('NFD')
    .replace(/[^a-z]/g, '')
    .replace(/(.)\1+/g, '$1')
    .replace(/(?<=[aeiou][a-z]*)(es?|s)$/, '');
  let sayable = '';
  for (const [at, letter] of [...word].entries()) {
    const next = word[at + 1] ?? '';
    const isVowel = (some: string) => (VOWELS as readonly string[]).includes(some);
    const closes = (CLOSING as readonly string[]).includes(letter) && isVowel(sayable.at(-1) ?? '');
    sayable += isVowel(letter) || isVowel(next) || closes ? letter : `${letter}a`;
  }
  return sayable;
}
