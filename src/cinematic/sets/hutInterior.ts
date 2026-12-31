import { blend, dressed, MODELS, roughNoise, smoothstep, type CinematicSet, type Rgb } from './kit';

const EARTH: Rgb = [0.44, 0.33, 0.23];
const HIDE: Rgb = [0.42, 0.27, 0.16];
const HIDE_EDGE: Rgb = [0.72, 0.6, 0.45];
const WORN: Rgb = [0.3, 0.21, 0.14];

/** Les fourrures vides, étendues à plat : 1 au milieu, 0 au bord. */
function hide(x: number, z: number): number {
  const ragged = (roughNoise(x * 3 + 5, z * 3) - 0.5) * 0.5;
  const spread = (cx: number, cz: number, wide: number, deep: number): number => 1 - Math.hypot((x - cx) / wide, (z - cz) / deep) + ragged;
  return Math.max(0, spread(-1.45, -0.75, 1.15, 0.6), spread(-1.35, 0.85, 1, 0.5));
}

export const HUT_INTERIOR: CinematicSet = {
  name: 'hut-interior',
  label: 'L’intérieur de la hutte',
  origin: { x: 400, z: 300 },
  sheltered: true,
  island: {
    size: 9,
    resolution: 226,
    height: (x, z) => 0.05 * (roughNoise(x * 1.2, z * 1.2) - 0.5) + 0.05 * smoothstep(0, 0.12, hide(x, z)) * (0.7 + 0.6 * roughNoise(x * 7, z * 7)),
    paint: (x, z) => {
      const fur = hide(x, z);
      const earth = blend(EARTH, WORN, roughNoise(x * 1.7, z * 1.7));
      return fur > 0.02 ? blend(HIDE_EDGE, HIDE, smoothstep(0.05, 0.3, fur) * (0.6 + 0.6 * roughNoise(x * 9, z * 9))) : earth;
    },
    props: dressed([
      { model: 'hearth', x: 0, z: 0, yaw: 0, height: 0.24 },
      { model: 'hutInside', x: -0.7, z: -0.7, yaw: Math.PI / 4, height: 4.8 },
      // La même, un peu plus grande, derrière : elle bouche le jour entre les peaux.
      { model: 'hutInside', x: -0.7, z: -0.7, yaw: Math.PI / 4 + 0.08, height: 5.1 },
      // Le pan de droite ferme la hutte derrière Awa.
      { model: 'hutInside', x: 0.9, z: -1, yaw: -0.4, height: 5 },
      { model: 'emberBasket', x: 0.42, z: 0.42, yaw: 0.8, height: 0.2 },
    ]),
  },
  scenery: { glowing: [MODELS.hearth, MODELS.emberBasket] },
};
