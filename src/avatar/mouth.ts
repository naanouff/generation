import type { Letter, Vowel } from '../language/alphabet';
import { VOWELS } from '../language/alphabet';
import type { Speech } from '../language/speech';
import { FACE_CONTROLS, type FaceControl } from './face';

/** Une bouche, de 0 à 1 pour chaque geste. `share` : la part que la parole prend sur l’expression. */
export type Mouth = { readonly open: number; readonly round: number; readonly wide: number; readonly tongue: number; readonly share: number };
type Gesture = Partial<Omit<Mouth, 'share'>>;

const VOWEL_MOUTHS: Readonly<Record<Vowel, Required<Gesture>>> = {
  a: { open: 0.72, round: 0, wide: 0.1, tongue: 0 },
  e: { open: 0.42, round: 0, wide: 0.55, tongue: 0.1 },
  i: { open: 0.2, round: 0, wide: 1, tongue: 0.25 },
  o: { open: 0.45, round: 0.7, wide: 0, tongue: 0 },
  u: { open: 0.28, round: 1, wide: 0, tongue: 0 },
};
/** Une consonne ne dit que ce qu’elle impose : pour le reste, la bouche prépare déjà la voyelle. */
const CONSONANT_MOUTHS: Readonly<Record<Exclude<Letter, Vowel>, Gesture & { open: number }>> = {
  p: { open: 0 },
  m: { open: 0 },
  w: { open: 0.12, round: 1, wide: 0 },
  t: { open: 0.16, tongue: 0.8 },
  n: { open: 0.18, tongue: 0.9 },
  l: { open: 0.26, tongue: 1 },
  r: { open: 0.24, tongue: 0.7 },
  s: { open: 0.1, tongue: 0.3 },
  k: { open: 0.24, tongue: 0 },
};
/** Ce qu’une consonne laisse voir de la voyelle voisine. */
const LEAN = 0.75;
const REST: Mouth = { open: 0, round: 0, wide: 0, tongue: 0, share: 0 };
/** Le temps de se préparer à parler, puis de se refermer. */
export const BEFORE = 0.14;
export const AFTER = 0.25;

type Key = { readonly t: number; readonly mouth: Mouth };
/** Une phrase prête à être jouée : la bouche s’y lit à n’importe quel instant. */
export type MouthTrack = readonly Key[];

const isVowel = (letter: Letter | null | undefined): letter is Vowel => (VOWELS as readonly (string | null | undefined)[]).includes(letter);

/** La suite des bouches d’une phrase. */
export function mouthTrack({ sounds, duration }: Speech): MouthTrack {
  if (sounds.length === 0) return [];
  const keys: Key[] = [{ t: -BEFORE, mouth: REST }];
  sounds.forEach(({ letter, start, end }, at) => {
    const place = (share: number): number => start + (end - start) * share;
    if (letter === null) {
      const still = { ...REST, share: 1 };
      keys.push({ t: Math.min(place(0.5), start + 0.12), mouth: still }, { t: Math.max(place(0.5), end - 0.1), mouth: still });
    } else if (isVowel(letter)) {
      keys.push({ t: place(0.35), mouth: { ...VOWEL_MOUTHS[letter], share: 1 } }, { t: place(0.65), mouth: { ...VOWEL_MOUTHS[letter], share: 1 } });
    } else {
      const beside = [sounds[at + 1]?.letter, sounds[at - 1]?.letter].find(isVowel);
      const { round, wide, tongue } = beside ? VOWEL_MOUTHS[beside] : REST;
      const mouth = { round: round * LEAN, wide: wide * LEAN, tongue, ...CONSONANT_MOUTHS[letter], share: 1 };
      // Les lèvres restent jointes assez longtemps pour que l’œil le voie.
      const held = mouth.open === 0 ? [0.2, 0.8] : [0.5];
      for (const share of held) keys.push({ t: place(share), mouth });
    }
  });
  return [...keys, { t: duration + AFTER, mouth: REST }];
}

/** La bouche à cet instant de la phrase. Le même instant donne toujours la même image. */
export function mouthAt(track: MouthTrack, seconds: number): Mouth {
  const next = track.findIndex(({ t }) => t > seconds);
  if (next < 1) return REST;
  const [from, to] = [track[next - 1]!, track[next]!];
  const u = (seconds - from.t) / (to.t - from.t);
  const eased = u * u * (3 - 2 * u);
  const mix = (key: keyof Mouth): number => from.mouth[key] + (to.mouth[key] - from.mouth[key]) * eased;
  return { open: mix('open'), round: mix('round'), wide: mix('wide'), tongue: mix('tongue'), share: mix('share') };
}

/** Ce que l’expression garde de ses coins de bouche pendant la parole. */
const KEPT = 0.55;
const WIDE_SMILE = 0.3;

/**
 * La parole prend la bouche, l’émotion garde le reste du visage.
 * `strength` : une voix basse ouvre moins la bouche, mais `m` et `p` la ferment toujours.
 */
export function speakOver(weights: readonly number[], mouth: Mouth, strength = 1): number[] {
  const { share } = mouth;
  const kept = 1 - share * (1 - KEPT);
  const spoken: Partial<Record<FaceControl, (weight: number) => number>> = {
    smile: (weight) => Math.min(1, weight * kept + mouth.wide * WIDE_SMILE * strength),
    frown: (weight) => weight * kept,
    mouthRound: (weight) => weight * (1 - share) + mouth.round * (0.5 + 0.5 * strength),
    jawOpen: (weight) => weight * (1 - share) + mouth.open * strength,
    tongueUp: (weight) => weight * (1 - share) + mouth.tongue * share,
  };
  return FACE_CONTROLS.map((control, at) => spoken[control]?.(weights[at]!) ?? weights[at]!);
}
