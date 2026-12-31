import { blend, dressed, growTufts, mix, noise, roughNoise, scatter, smoothstep, type CinematicSet, type Rgb } from './kit';

// L’image est en noir et blanc : c’est la clarté qui sépare la poussière du chemin de la terre du champ.
const DUST: Rgb = [0.69, 0.59, 0.44];
const DRY_EARTH: Rgb = [0.6, 0.5, 0.36];
const BANK: Rgb = [0.24, 0.18, 0.11];
const DRY_GRASS: Rgb = [0.5, 0.45, 0.24];
const GRASS: Rgb = [0.36, 0.39, 0.19];

/** Le bord du champ, au fond, puis le bord de devant : le chemin s’ouvre à gauche, et l’herbe revient à droite. */
const BACK_EDGE = -1.15;
const FRONT_EDGE = { left: 2.6, right: 0.52 };
/** Le champ domine le chemin d’un petit talus, en mètres : sa hauteur, et sa largeur. Devant, si près de la caméra, il boucherait la vue. */
const RIDGE = { rise: 0.085, front: 0.015, width: 0.08 };

/** À quelle distance du bord du chemin : négatif dessus, positif dans l’herbe. */
export function offTrail(x: number, z: number): number {
  const back = BACK_EDGE + 0.12 * Math.sin(x * 0.7) - z;
  const front = z - mix(FRONT_EDGE.left, FRONT_EDGE.right, smoothstep(-0.2, 0.3, x));
  return Math.max(back, front) + (noise(x * 2.1, z * 2.1) - 0.5) * 0.24 + (noise(x * 8, z * 8) - 0.5) * 0.07;
}

function height(x: number, z: number): number {
  const off = offTrail(x, z);
  const far = Math.max(0, Math.abs(z) - 1);
  // Des bosses légères : plus hautes, les semelles flotteraient au-dessus des creux.
  const trodden = 0.03 * (roughNoise(x * 1.4, z * 1.4) - 0.5) + 0.012 * (noise(x * 6, z * 6) - 0.5);
  const field = (z < 0 ? RIDGE.rise : RIDGE.front) * smoothstep(0, RIDGE.width, off) + 0.05 * Math.min(Math.max(0, off), 3);
  return trodden + field + 6 * smoothstep(8, 60, -z) + 0.5 * (roughNoise(x * 0.1, z * 0.1) - 0.5) * smoothstep(3, 10, far);
}

function paint(x: number, z: number): Rgb {
  const off = offTrail(x, z);
  const trail = blend(DUST, DRY_EARTH, smoothstep(0.3, 0.7, roughNoise(x * 1.9, z * 3.1)));
  const meadow = blend(DRY_GRASS, GRASS, smoothstep(0.3, 0.65, roughNoise(x * 0.25, z * 0.25)));
  const bank = z < 0 ? blend(BANK, meadow, smoothstep(0.1, 0.3, off)) : meadow;
  return blend(trail, bank, smoothstep(-0.03, 0.03, off));
}

const STRAW: readonly [Rgb, Rgb] = [[0.72, 0.62, 0.34], [0.46, 0.48, 0.22]];

export const PATH: CinematicSet = {
  name: 'path',
  label: 'Le chemin',
  island: {
    size: 160,
    resolution: 321,
    height,
    paint,
    // Des graviers sur la terre battue, plus serrés au pied du talus, où les pas les poussent.
    matter: (x, z) => {
      const off = offTrail(x, z);
      return { snow: 0, stone: off > 0 ? 0.1 : mix(0.5, 0.95, smoothstep(-0.45, -0.05, off)), haze: 0 };
    },
    focus: { x: 0, z: 0.3, fine: 0.05 },
    props: dressed([
      ...scatter(41, 14, 'pebbles', { x: [-5, 5], z: [-1.1, 1.4] }, [0.025, 0.05], (x, z) => offTrail(x, z) < -0.1),
      ...scatter(49, 16, 'boulder', { x: [-4.5, 4.5], z: [-1.2, 1.5] }, [0.03, 0.075], (x, z) => offTrail(x, z) < -0.05).map((stone) => ({ ...stone, lift: -0.012 })),
      ...scatter(44, 13, 'bankRock', { x: [-6, 6], z: [-1.6, -0.9] }, [0.09, 0.2], (x, z) => Math.abs(offTrail(x, z)) < 0.1).map((rock) => ({ ...rock, lift: -0.03 })),
      { model: 'bankRock', x: -1.05, z: -1.12, yaw: 0.7, height: 0.2, lift: -0.03 },
      { model: 'bankRock', x: 0.16, z: 0.68, yaw: 2.2, height: 0.05, lift: -0.02 },
      ...scatter(42, 26, 'bush', { x: [-24, 24], z: [-26, -7] }, [0.8, 1.6]),
      ...scatter(63, 26, 'tree', { x: [-40, 40], z: [-46, -20] }, [6, 9]),
    ]),
  },
  scenery: {
    tufts: [
      ...growTufts(45, 5200, { x: [-14, 14], z: [-16, -1] }, [0.25, 0.7], STRAW, (x, z) => smoothstep(0.12, 0.5, offTrail(x, z)) * smoothstep(0.3, 0.55, roughNoise(x * 0.7, z * 0.7))),
      // La lisière : une herbe courte et serrée, jusqu’au bord du talus.
      ...growTufts(50, 5200, { x: [-7, 7], z: [-2, -0.8] }, [0.09, 0.3], STRAW, (x, z) => smoothstep(0.07, 0.11, offTrail(x, z)) * (1 - 0.6 * smoothstep(0.2, 0.7, offTrail(x, z)))),
      // Le premier plan, à droite : assez bas pour laisser voir les bottes.
      ...growTufts(46, 1500, { x: [-0.2, 1.5], z: [0.35, 1.55] }, [0.04, 0.15], STRAW, (x, z) => smoothstep(0, 0.1, offTrail(x, z))),
    ],
    forest: [
      ...scatter(48, 90, 'tree', { x: [-75, 75], z: [-76, -44] }, [7, 11]),
      ...scatter(51, 190, 'boulder', { x: [-5, 5], z: [-1.2, 1.7] }, [0.01, 0.032], (x, z) => offTrail(x, z) < 0).map((stone) => ({ ...stone, lift: -0.004 })),
    ],
  },
};
