import { blend, dressed, MODELS, roughNoise, scatter, type CinematicSet, type Pelt, type Rgb } from './kit';

const EARTH: Rgb = [0.5, 0.39, 0.28];
const WORN: Rgb = [0.36, 0.26, 0.18];

/** Les couches vides, comme sur le croquis : une peau entière au fond, une autre qui entre par le bas à gauche. */
const PELTS: readonly Pelt[] = [
  { x: -1.15, z: -0.85, yaw: 0.12, length: 1.75, seed: 71, back: [0.42, 0.3, 0.2], edge: [0.86, 0.77, 0.63] },
  { x: -1.5, z: 0.75, yaw: 0.55, length: 1.7, seed: 72, back: [0.56, 0.47, 0.38], edge: [0.9, 0.85, 0.76] },
  { x: 0.75, z: -1.75, yaw: -0.5, length: 1.5, seed: 73, back: [0.34, 0.24, 0.17], edge: [0.74, 0.62, 0.48] },
];

export const HUT_INTERIOR: CinematicSet = {
  name: 'hut-interior',
  label: 'L’intérieur de la hutte',
  origin: { x: 400, z: 300 },
  sheltered: true,
  island: {
    size: 9,
    resolution: 226,
    height: (x, z) => 0.07 * (roughNoise(x * 1.2, z * 1.2) - 0.5),
    paint: (x, z) => blend(EARTH, WORN, roughNoise(x * 1.7, z * 1.7)),
    matter: () => ({ snow: 0, stone: 0.75, haze: 0 }),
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
  scenery: {
    glowing: [MODELS.hearth, MODELS.emberBasket],
    pelts: PELTS,
    // Quelques cailloux plus gros que ceux du sol, hors du foyer et d’Awa.
    forest: scatter(74, 46, 'boulder', { x: [-1.8, 1.8], z: [-1.6, 2] }, [0.018, 0.05], (x, z) => Math.hypot(x, z) > 0.62 && Math.hypot(x - 0.95, z) > 0.45).map((stone) => ({ ...stone, lift: 0.03 })),
  },
};
