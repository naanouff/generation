import { readClause, type Said } from './clause';
import { tokensOf } from './frenchTokens';

export type { Said };
export type Translation = {
  readonly text: string;
  readonly words: readonly Said[];
  /** Les mots français qui manquent au vocabulaire. */
  readonly unknown: readonly string[];
};

const PAUSE = /^[.!?…,;:]$/;
const END = /^[.!?…]$/;

/** Traduit un texte français dans la langue de la montagne. Le même texte donne toujours la même phrase. */
export function translate(french: string): Translation {
  const tokens = tokensOf(french);
  const words: Said[] = [];
  let text = '';
  for (let from = 0; from < tokens.length; ) {
    const found = tokens.findIndex((token, at) => at >= from && PAUSE.test(token.text));
    const to = found < 0 ? tokens.length : found;
    const mark = tokens[to]?.text ?? '';
    const said = readClause(tokens.slice(from, to), mark === '?');
    if (said.length > 0) {
      const line = said.map(({ word }) => word).join(' ');
      const starts = text === '' || END.test(text.at(-1)!);
      text += `${text ? ' ' : ''}${starts ? line[0]!.toUpperCase() + line.slice(1) : line}${mark}`;
      words.push(...said);
    } else if (END.test(mark)) text = text.replace(/[,;:]?$/, mark);
    from = to + 1;
  }
  return { text: words.length > 0 ? text : '', words, unknown: [...new Set(words.flatMap(({ meaning, unknown }) => (unknown ? [meaning] : [])))] };
}
