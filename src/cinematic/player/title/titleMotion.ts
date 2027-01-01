/** La chorégraphie du titre : ce que vaut chaque morceau `into` secondes après le début. Tout se calcule, rien ne se joue : l’image est la même en pause. */

/** Une seule braise, à un instant : sa place dans le repère du logo, sa taille et sa force. */
export type Ember = { x: number; y: number; radius: number; alpha: number; colour: string };

const EMBER_COLOURS = ['#f79b2e', '#ffca4b', '#f27219', '#ffd97d'] as const;
const EMBERS = 28;

/** La part faite d’un mouvement qui part à `start` et dure `length` secondes. */
export function share(into: number, start: number, length: number): number {
  return Math.min(1, Math.max(0, (into - start) / length));
}

const outQuart = (u: number): number => 1 - (1 - u) ** 4;
const inOutSine = (u: number): number => (1 - Math.cos(Math.PI * u)) / 2;
const mix = (from: number, to: number, u: number): number => from + (to - from) * u;

/** La pierre `index` monte à sa place, une par dixième de seconde. */
export function stoneAt(into: number, index: number): { alpha: number; drop: number } {
  const u = outQuart(share(into, 0.1 * (index + 1), 1));
  return { alpha: u, drop: 15 * (1 - u) };
}

/** La flamme prend, dépasse un peu sa taille, puis vacille. `lean` est en radians. */
export function flameAt(into: number, { start, length, sway, period }: { start: number; length: number; sway: number; period: number }): { alpha: number; wide: number; tall: number; lean: number } {
  const u = share(into, start, length);
  const rising = u < 0.6;
  const part = outQuart(rising ? u / 0.6 : (u - 0.6) / 0.4);
  const settled = Math.max(0, into - start - length);
  const sways = (1 - Math.cos((Math.PI * settled) / period)) / 2;
  return {
    alpha: rising ? part : 1,
    wide: rising ? mix(0.8, 0.98, part) : mix(0.98, 1, part),
    tall: (rising ? mix(0.2, 1.06, part) : mix(1.06, 1, part)) + 0.04 * sways,
    lean: sway * sways,
  };
}

/** Le feu entier sort du flou et de la lumière. */
export function fireAt(into: number): { alpha: number; scale: number; blur: number; light: number } {
  const u = outQuart(share(into, 0, 2.2));
  return { alpha: Math.min(1, u / 0.4), scale: mix(0.9, 1, u), blur: mix(8, 0, u), light: mix(2.5, 1, u) };
}

export function haloAt(into: number): { alpha: number; scale: number } {
  const u = share(into, 0.3, 3);
  return u < 0.3 ? { alpha: u / 0.3, scale: mix(0.4, 1.1, u / 0.3) } : { alpha: mix(1, 0.45, (u - 0.3) / 0.7), scale: mix(1.1, 1, (u - 0.3) / 0.7) };
}

/** Le contour des lettres se trace, elles se remplissent, puis un reflet les traverse. */
export function lettersAt(into: number): { traced: number; outline: number; filled: number; gleam: number | null } {
  const gleam = share(into, 2.9, 1.8);
  return {
    traced: inOutSine(share(into, 1, 2.2)),
    outline: 1 - share(into, 3, 0.6),
    filled: outQuart(share(into, 2.6, 0.8)),
    gleam: gleam > 0 && gleam < 1 ? inOutSine(gleam) : null,
  };
}

export function embersAt(into: number): Ember[] {
  return Array.from({ length: EMBERS }, (_, index) => {
    const pick = (salt: number): number => fraction(Math.sin(index * 127.1 + salt * 311.7) * 43758.5453);
    const lived = into - mix(0.4, 2.6, pick(1));
    const age = fraction(Math.max(0, lived) / mix(1.6, 3.2, pick(2)));
    return {
      x: 137 + mix(-62, 62, pick(3)) + mix(-45, 45, pick(4)) * age,
      y: mix(160, 200, pick(5)) - mix(80, 150, pick(6)) * age,
      radius: mix(1, 2.8, pick(7)),
      alpha: lived <= 0 ? 0 : 0.9 * Math.min(age / 0.15, (1 - age) / 0.85),
      colour: EMBER_COLOURS[index % EMBER_COLOURS.length]!,
    };
  });
}

function fraction(value: number): number {
  return value - Math.floor(value);
}
