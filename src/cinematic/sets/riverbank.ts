import type { Beast } from '../beasts';
import type { Fish } from '../fish';
import { blend, curve, dressed, growTufts, mix, noise, roughNoise, scatter, smoothstep, type CinematicSet, type Crowded, type Matter, type Rgb, type Tuft } from './kit';

const TURF: Rgb = [0.35, 0.46, 0.22];
const UNDERWOOD: Rgb = [0.24, 0.27, 0.15];
const SHINGLE: Rgb = [0.63, 0.59, 0.52];
const WET: Rgb = [0.34, 0.32, 0.28];
const BED: Rgb = [0.15, 0.16, 0.13];
const STRAW: readonly [Rgb, Rgb] = [[0.42, 0.54, 0.24], [0.66, 0.68, 0.4]];

/** La surface de l’eau. */
export const WATER = 0;

/** Les deux bords de l’eau, vus de dessus : leur x, selon z. La rivière vient du fond, tourne derrière le bois, et passe à droite de la caméra. */
export const nearEdge = curve([[-95, -16], [-72, -1], [-50, 3], [-34, 1.4], [-20, -1.3], [-10, -2.4], [-5, -1.7], [-2, -0.45], [0.2, 0.72], [1.2, 0.72], [4, 1.5], [12, 3]]);
export const farEdge = curve([[-95, -8], [-72, 9], [-50, 12], [-34, 9.5], [-24, 7.6], [-14, 7.2], [-6, 9.6], [4, 13], [12, 16]]);

/** À quelle distance du bord : positive dans l’eau, négative à terre. */
export function wet(x: number, z: number): number {
  return Math.min(x - nearEdge(z), farEdge(z) - x);
}

function height(x: number, z: number): number {
  const side = wet(x, z) + 0.35 * (roughNoise(x * 0.9, z * 0.9) - 0.5) * smoothstep(0, 1, Math.abs(wet(x, z)));
  if (side > 0) return WATER - 0.22 * Math.min(side, 2.2) - 0.75 * smoothstep(2, 5, side);
  const out = -side;
  // De ce côté, une grève en pente douce puis le talus du bois ; en face, la berge monte tout de suite.
  const near = x < nearEdge(z);
  const rise = near ? 0.11 * Math.min(out, 3) + 0.42 * smoothstep(2.2, 3.3, out) : 0.5 * smoothstep(0, 1.6, out);
  return WATER + rise + 0.05 * Math.max(0, out - 3) + 0.25 * smoothstep(3, 8, out) * roughNoise(x * 0.3, z * 0.3);
}

function shingle(x: number, z: number): number {
  const out = -wet(x, z) + 0.9 * (roughNoise(x * 0.8, z * 0.8) - 0.5);
  return 1 - smoothstep(x < nearEdge(z) ? 2.2 : 0.3, x < nearEdge(z) ? 2.9 : 0.9, out);
}

function paint(x: number, z: number): Rgb {
  const under = smoothstep(4, 9, -wet(x, z)) * 0.8;
  const land = blend(blend(TURF, UNDERWOOD, under), SHINGLE, shingle(x, z));
  // Plus loin du bord, le lit est sombre : les poissons s’y détachent.
  return blend(blend(land, WET, smoothstep(-0.35, -0.02, wet(x, z))), BED, smoothstep(0.4, 1.3, wet(x, z)));
}

function matter(x: number, z: number): Matter {
  return { snow: 0, stone: Math.max(0.12, 0.95 * shingle(x, z) * (1 - smoothstep(0.3, 1.1, wet(x, z)))), haze: 0.55 * smoothstep(35, 130, Math.hypot(x, z)) };
}

/** Là où s’agenouille Tor, où se tient Awa, et sous la caméra : pas de galet en travers. */
const clear = (x: number, z: number): boolean => Math.hypot(x + 0.35, z - 0.2) > 0.5 && Math.hypot(x + 1.5, z + 0.9) > 0.38;

const PEBBLE: readonly [Rgb, Rgb] = [[0.4, 0.38, 0.35], [0.82, 0.79, 0.72]];
/** Les galets : serrés au bord de l’eau, dessus et dessous, puis plus rares. */
export const PEBBLES: readonly Tuft[] = [
  ...growTufts(91, 5200, { x: [-3.2, 4], z: [-7, 2.6] }, [0.05, 0.15], PEBBLE, (x, z) => (clear(x, z) ? 0.12 + 0.75 * (1 - smoothstep(0.3, 1.5, Math.abs(wet(x, z) + 0.1 + 0.8 * (noise(x * 1.1, z * 1.1) - 0.5)))) : 0)).filter(({ x, z }) => wet(x, z) > -2.4),
  ...growTufts(92, 420, { x: [-3.2, 4], z: [-9, 2.4] }, [0.18, 0.34], PEBBLE, (x, z) => (clear(x, z) ? 0.7 * (1 - smoothstep(0.4, 1.4, Math.abs(wet(x, z)))) : 0)),
];
/** Au loin, des pierres suivent les deux bords. */
const EDGE_STONES: readonly Crowded[] = scatter(93, 150, 'boulder', { x: [-6, 14], z: [-40, -5] }, [0.12, 0.45], (x, z) => Math.abs(wet(x, z)) < 0.8).map((stone) => ({ ...stone, lift: -stone.height * 0.2, pale: 0.08 }));

/** Les truites, que Tor n’avait jamais vues en montagne. La première saute pour attirer son regard, la deuxième quand la caméra arrive. */
export const FISH: readonly Fish[] = [
  { x: 3.1, z: -1.5, yaw: 4.35, length: 0.6, depth: 0.12, speed: 0.03, leap: { t: 4.2, ahead: 1.15 } },
  { x: 2.6, z: -0.35, yaw: 4.1, length: 0.52, depth: 0.12, speed: 0.04, leap: { t: 7, ahead: 0.9 } },
  { x: 1.65, z: -0.75, yaw: 4.3, length: 0.5, depth: 0.1, speed: 0.03 },
  { x: 2.45, z: -1.2, yaw: 3.95, length: 0.55, depth: 0.12, speed: 0.035 },
  { x: 1.75, z: -1.5, yaw: 4.5, length: 0.44, depth: 0.1, speed: 0.035 },
  { x: 3.2, z: -0.7, yaw: 4.25, length: 0.5, depth: 0.12, speed: 0.03 },
  { x: 2.4, z: -2.1, yaw: 4.2, length: 0.46, depth: 0.1, speed: 0.035 },
];

/** Deux canards au fil de l’eau, et un lièvre au bord du bois, qui s’éloigne d’un bond. */
export const WILDLIFE: readonly Beast[] = [
  { animal: 'drake', x: 2.7, z: -5.2, yaw: 5.1, height: 0.5, act: 'swim', speed: 0.09 },
  { animal: 'duck', x: 3.5, z: -5.9, yaw: 5.0, height: 0.47, act: 'swim', speed: 0.09 },
  { animal: 'hare', x: -2.5, z: -0.85, yaw: 1.2, height: 0.5, act: 'graze', dashes: [{ t: 3, seconds: 0.5, ahead: 0.35 }] },
];

const wooded = (from: number) => (x: number, z: number): boolean => wet(x, z) < -from && roughNoise(x * 0.09 + 3, z * 0.09) > 0.34;

export const RIVERBANK: CinematicSet = {
  name: 'riverbank',
  label: 'La grève aux galets',
  island: {
    size: 320,
    resolution: 421,
    focus: { x: 0, z: -1, fine: 0.06 },
    height,
    paint,
    matter,
    props: dressed([
      // Le premier plan du croquis : un gros bloc et une branche morte à gauche, des pierres dans l’eau à droite.
      { model: 'boulder', x: -1.5, z: 0.75, yaw: 0.5, height: 0.42, lift: -0.08 },
      { model: 'stick', x: -0.75, z: 1.15, yaw: 0.25, height: 1.7, lift: 0.03, tilt: 1.5 },
      { model: 'boulder', x: 0.62, z: -0.42, yaw: 2.2, height: 0.24, lift: -0.05 },
      { model: 'boulder', x: 0.95, z: 0.62, yaw: 4, height: 0.27, lift: -0.03 },
      { model: 'boulder', x: 2.75, z: 0.35, yaw: 1.2, height: 0.36, lift: -0.05 },
      { model: 'boulder', x: 2.25, z: -2.6, yaw: 5.2, height: 0.55, lift: -0.02 },
      { model: 'boulder', x: -2.3, z: -2.9, yaw: 1, height: 0.62, lift: -0.1 },
      { model: 'boulder', x: -3.1, z: -2.2, yaw: 3.3, height: 0.85, lift: -0.15 },
      { model: 'bankRock', x: -2.2, z: -4.6, yaw: 0.2, height: 0.4, lift: -0.05 },
      // Le bois de ce côté de l’eau, au-dessus d’Awa.
      { model: 'tree', x: -4.3, z: -3.6, yaw: 0.8, height: 6.2 },
      { model: 'tree', x: -4.6, z: -7.6, yaw: 2.4, height: 6.6 },
      { model: 'tree', x: -6.7, z: -5.8, yaw: 4.4, height: 7 },
      { model: 'tree', x: -5.5, z: -12.5, yaw: 1.3, height: 7 },
      { model: 'bush', x: -4.2, z: -5.3, yaw: 1.2, height: 0.9 },
      { model: 'bush', x: -3.5, z: -1.1, yaw: 3, height: 0.7 },
      // L’autre rive : deux sapins, et un tronc tombé dans l’eau.
      { model: 'fir', x: 9.6, z: -13.6, yaw: 1, height: 8.5 },
      { model: 'fir', x: 12.2, z: -11.2, yaw: 3, height: 9.5 },
      { model: 'fir', x: 8.7, z: -20, yaw: 5, height: 7.5 },
      { model: 'stick', x: 8.8, z: -11.4, yaw: 0.35, height: 4.6, lift: 0.25, tilt: 1.75 },
      { model: 'stick', x: 8.2, z: -11, yaw: -0.5, height: 3.4, lift: 0.3, tilt: 1.3 },
      { model: 'boulder', x: 6.8, z: -11.8, yaw: 2, height: 0.9, lift: 0.1 },
      { model: 'boulder', x: 8.4, z: -9.2, yaw: 0.7, height: 0.8, lift: 0 },
      { model: 'bush', x: 9.2, z: -16, yaw: 2, height: 1.4 },
      { model: 'bush', x: 10.8, z: -9, yaw: 4, height: 1.2 },
    ]),
  },
  scenery: {
    clearWater: {
      level: WATER,
      size: 320,
      resolution: 281,
      focus: { x: 1, z: -1, fine: 0.08 },
      // Une maille de trop vers la terre : le sol cache le bord de la nappe.
      depth: (x, z) => (wet(x, z) < -1.5 ? 0 : Math.min(1, Math.max(0.001, (WATER - height(x, z)) / 1.2))),
    },
    pebbles: PEBBLES,
    beasts: WILDLIFE,
    shoal: { level: WATER, fish: FISH },
    tufts: [
      ...growTufts(94, 5200, { x: [-9, -1], z: [-14, 3] }, [0.12, 0.42], STRAW, (x, z) => smoothstep(2.3, 3.2, -wet(x, z)) * smoothstep(0.32, 0.55, roughNoise(x * 0.7, z * 0.7))),
      ...growTufts(95, 9000, { x: [-14, 30], z: [-60, 2] }, [0.3, 0.8], STRAW, (x, z) => (x > nearEdge(z) ? smoothstep(0.5, 1.4, -wet(x, z)) : z < -12 ? smoothstep(2, 4, -wet(x, z)) : 0) * smoothstep(0.35, 0.6, roughNoise(x * 0.3, z * 0.3))),
    ],
    forest: [
      ...EDGE_STONES,
      ...scatter(96, 330, 'tree', { x: [-70, 75], z: [-125, 6] }, [5.5, 8.5], (x, z) => wooded(x > nearEdge(z) ? 4 : 6)(x, z) && !(z > -9 && x < 0)).map((tree) => ({ ...tree, pale: 0.12 * smoothstep(20, 110, -tree.z) })),
      ...scatter(97, 90, 'fir', { x: [-70, 75], z: [-125, 6] }, [6.5, 10], (x, z) => wooded(x > nearEdge(z) ? 3 : 8)(x, z) && !(z > -9 && x < 0)).map((tree) => ({ ...tree, pale: 0.12 * smoothstep(20, 110, -tree.z) })),
      ...scatter(98, 60, 'bush', { x: [-20, 40], z: [-70, -8] }, [0.8, 1.7], (x, z) => Math.abs(wet(x, z) + 2.4) < 1.5).map((bush) => ({ ...bush, height: mix(0.8, bush.height, 0.8) })),
    ],
  },
};
