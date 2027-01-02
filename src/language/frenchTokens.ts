import { plain } from './frenchForms';

export type Token = {
  readonly text: string;
  /** Une majuscule en pleine phrase : un nom propre. */
  readonly capital: boolean;
  /** Il suivait un tiret : « donne-moi », « viens-tu ». */
  readonly tied: boolean;
};

const END = "(?![\\p{L}'-])";
/** Des tours français à remettre droit avant de lire mot à mot. `être_fait` : le verbe être, au temps de « fait ». */
const TURNS: readonly [RegExp, string][] = [
  [/(?<!\p{L})il (n'|ne )?y (a|avait|aura|aurait)(?!\p{L})/gu, '$1exister_$2'],
  [/(?<!\p{L})y a(?!\p{L})/gu, 'exister_a'],
  [/(?<!\p{L})qu'est-ce (que |qu')/gu, 'quoi '],
  [/(?<!\p{L})est-ce (que |qu')/gu, ''],
  [/(?<!\p{L})parce (que |qu')/gu, 'parce-que '],
  [new RegExp(`(?<!\\p{L})au revoir${END}`, 'gu'), 'au-revoir'],
  [new RegExp(`(?<!\\p{L})tout le monde${END}`, 'gu'), 'tous les gens'],
  [/(?<!\p{L})s'il (te|vous) plaît/gu, ''],
  [
    new RegExp(`(?<!\\p{L})il (ne |n')?(fait|faisait|fera) (?=(pas |plus )?(très |trop |plus |encore )?(froid|chaud|nuit|jour|sombre|noir|humide|sec)${END})`, 'gu'),
    '$1être_$2 ',
  ],
  [/(?<!\p{L})en train (de |d')/gu, ''],
  [/(?<!\p{L})aux? /gu, 'à '],
];

/** Les mots qui gardent leur tiret. */
const WHOLE = new Set(['peut-être', 'là-bas', 'parce-que', 'au-revoir']);

/** Les mots et les signes d’un texte français, les tours remis droit. */
export function tokensOf(french: string): Token[] {
  const names = new Set([...french.matchAll(/(?<![\p{L}]|^\s*|[.!?…]\s*)\p{Lu}\p{L}*/gu)].map(([word]) => plain(word)));
  let text = plain(french).replace(/\s+/g, ' ');
  for (const [from, to] of TURNS) text = text.replace(from, to);
  return [...text.matchAll(/aujourd'hui|[\p{L}_]+(?:-\p{L}+)*'?|\d+|[.!?…,;:]/gu)].flatMap(([piece]) => {
    // « mange-t-il » : ce t n’est là que pour l’oreille.
    const pieces = WHOLE.has(piece) ? [piece] : piece.split('-').filter((part, at) => at === 0 || part !== 't');
    return pieces.map((part, at) => ({ text: part, capital: names.has(part), tied: at > 0 }));
  });
}
