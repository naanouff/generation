import type { FireKey } from './sequence';

/** La force du tison à cet instant : 1, il brûle bien ; 0, il est mort. Sans clé, il brûle bien. */
export function evaluateFire(keys: readonly FireKey[], local: number): number {
  const first = keys[0];
  if (!first) return 1;
  const held = keys.filter(({ t }) => t <= local).at(-1) ?? first;
  const next = keys.find(({ t }) => t > local);
  if (!next || next === first) return held.strength;
  const u = (local - held.t) / (next.t - held.t);
  return held.strength + (next.strength - held.strength) * u * u * (3 - 2 * u);
}

/** Le tison scintille : sa force à cet instant du film, avec de petits creux sans rythme. Faible, il vacille davantage. */
export function twinkle(strength: number, time: number): number {
  const waves = 0.42 * Math.sin(time * 5.3) + 0.33 * Math.sin(time * 11.9 + 1.7) + 0.25 * Math.sin(time * 23.7 + 0.4 + 2 * Math.sin(time * 1.9));
  const dip = 0.3 + 0.35 * (1 - strength);
  return strength * (1 - dip * (0.5 + 0.5 * waves));
}

/** La taille de sa lueur : un tison presque mort garde un point rouge, sans plus rien éclairer. */
export function fireSpan(strength: number): number {
  return strength > 0 ? 0.22 + 0.78 * strength : 0;
}
