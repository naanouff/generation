import { PROP_GROUND_SINK } from '../../mocup/blockout/propModels';
import { blend, dressed, growTufts, mix, noise, roughNoise, scatter, smoothstep, type CinematicSet, type Crowded, type Placed, type Rgb } from './kit';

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
  return trodden + field + 0.5 * (roughNoise(x * 0.1, z * 0.1) - 0.5) * smoothstep(3, 10, far);
}

function paint(x: number, z: number): Rgb {
  const off = offTrail(x, z);
  const trail = blend(DUST, DRY_EARTH, smoothstep(0.3, 0.7, roughNoise(x * 1.9, z * 3.1)));
  const meadow = blend(DRY_GRASS, GRASS, smoothstep(0.3, 0.65, roughNoise(x * 0.25, z * 0.25)));
  const bank = z < 0 ? blend(BANK, meadow, smoothstep(0.1, 0.3, off)) : meadow;
  return blend(trail, bank, smoothstep(-0.03, 0.03, off));
}

const STRAW: readonly [Rgb, Rgb] = [[0.72, 0.62, 0.34], [0.46, 0.48, 0.22]];
const EARS: readonly [Rgb, Rgb] = [[0.92, 0.82, 0.55], [0.5, 0.42, 0.24]];

/** Un caillou sort du sol, aux trois quarts : sans ce rehaussement, le moteur enterre tout ce qui est plus petit que quatre centimètres. Les uns sont clairs, les autres sombres. */
const onTop = (stone: Placed, index: number): Crowded => ({
  ...stone,
  lift: PROP_GROUND_SINK - stone.height * 0.25,
  pale: 0.05 + 0.25 * ((index * 0.618) % 1),
  shadow: true,
});
/** Une plante aussi, ses racines à peine dans la terre. */
const planted = (plant: Placed): Crowded => ({ ...plant, lift: PROP_GROUND_SINK - 0.01 });

/** Les pas passent là : on n’y laisse que de petits cailloux. */
const walked = (z: number): boolean => z > -0.6 && z < 0.35;
/** Les cailloux se regroupent : des coins en sont pleins, d’autres vides. */
const strewn = (x: number, z: number): boolean => offTrail(x, z) < -0.02 && noise(x * 2.3 + 5, z * 2.3) > 0.42;

const EDGE = { x: [-4.5, 4.5], z: [-1.75, -1] } as const;
const CORNER = { x: [0, 1.3], z: [0.5, 1.2] } as const;
/** Où poussent les bouquets du bord, de 0 à 1 : l’herbe s’y écarte. */
const bouquet = (x: number, z: number): number => {
  const off = offTrail(x, z);
  return off > 0.07 && off < 0.42 ? smoothstep(0.42, 0.55, noise(x * 1.9 + 3, z * 0.8 - 3)) : 0;
};
const inBouquet = (x: number, z: number): boolean => bouquet(x, z) > 0.5;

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
      return { snow: 0, stone: off > 0 ? 0.1 : mix(0.1, 0.4, smoothstep(-0.45, -0.05, off)), haze: 0 };
    },
    focus: { x: 0, z: 0.3, fine: 0.05 },
    props: dressed([
      ...scatter(41, 14, 'pebbles', { x: [-5, 5], z: [-1.1, 1.4] }, [0.025, 0.05], (x, z) => offTrail(x, z) < -0.1),
      ...scatter(44, 13, 'bankRock', { x: [-6, 6], z: [-1.6, -0.9] }, [0.09, 0.2], (x, z) => Math.abs(offTrail(x, z)) < 0.1).map((rock) => ({ ...rock, lift: -0.03 })),
      { model: 'bankRock', x: -1.05, z: -1.12, yaw: 0.7, height: 0.2, lift: -0.03 },
      { model: 'bankRock', x: 0.16, z: 0.68, yaw: 2.2, height: 0.05, lift: -0.02 },
    ]),
  },
  scenery: {
    wornWay: true,
    tufts: [
      ...growTufts(45, 5200, { x: [-14, 14], z: [-16, -1] }, [0.25, 0.7], STRAW, (x, z) => smoothstep(0.12, 0.5, offTrail(x, z)) * smoothstep(0.3, 0.55, roughNoise(x * 0.7, z * 0.7))),
      // La lisière : une herbe courte et serrée, jusqu’au bord du talus.
      ...growTufts(50, 5200, { x: [-7, 7], z: [-2, -0.8] }, [0.09, 0.3], STRAW, (x, z) => smoothstep(0.07, 0.11, offTrail(x, z)) * (1 - 0.6 * smoothstep(0.2, 0.7, offTrail(x, z))) * (1 - 0.85 * bouquet(x, z))),
      // Le premier plan, à droite : assez bas pour laisser voir les bottes.
      ...growTufts(46, 1500, { x: [-0.2, 1.5], z: [0.35, 1.55] }, [0.04, 0.15], STRAW, (x, z) => smoothstep(0, 0.1, offTrail(x, z))),
    ],
    // Des herbes en épi dépassent, comme sur le croquis.
    ears: [
      ...growTufts(52, 1500, { x: [-7, 7], z: [-2.2, -1] }, [0.35, 0.68], EARS, (x, z) => (0.12 + 0.3 * bouquet(x, z)) * smoothstep(0.07, 0.12, offTrail(x, z))),
      ...growTufts(53, 70, CORNER, [0.16, 0.3], EARS, (x, z) => 0.6 * smoothstep(0.02, 0.1, offTrail(x, z))),
    ],
    forest: [
      ...scatter(54, 34, 'wildCarrot', EDGE, [0.26, 0.42], inBouquet).map(planted),
      ...scatter(55, 34, 'flowers', EDGE, [0.16, 0.26], inBouquet).map(planted),
      ...scatter(56, 44, 'sprout', EDGE, [0.12, 0.24], inBouquet).map(planted),
      ...scatter(57, 6, 'sprout', CORNER, [0.05, 0.1], (x, z) => offTrail(x, z) > 0.02).map(planted),
      ...scatter(58, 4, 'flowers', CORNER, [0.08, 0.13], (x, z) => offTrail(x, z) > 0.03).map(planted),
      ...scatter(49, 24, 'boulder', { x: [-4.5, 4.5], z: [-1.2, 1.5] }, [0.035, 0.085], (x, z) => strewn(x, z) && !walked(z)).map(onTop),
      ...scatter(60, 40, 'bankRock', { x: [-4.5, 4.5], z: [-1.2, 1.6] }, [0.012, 0.04], (x, z) => strewn(x, z) && !walked(z)).map(onTop).map((stone) => ({ ...stone, pale: 0 })),
      ...scatter(51, 260, 'boulder', { x: [-5, 5], z: [-1.2, 1.7] }, [0.007, 0.026], strewn).map(onTop),
    ],
  },
};
