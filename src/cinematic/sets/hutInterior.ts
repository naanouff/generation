import { blend, dressed, MODELS, roughNoise, scatter, type CinematicSet, type Pelt, type Rgb } from './kit';

const EARTH: Rgb = [0.5, 0.39, 0.28];
const WORN: Rgb = [0.36, 0.26, 0.18];

/** Des peaux couvrent presque tout le sol : la terre battue ne reste nue qu’autour du foyer, où elles brûleraient. */
const PELTS: readonly Pelt[] = [
  { x: -0.35, z: -1.75, yaw: 0.2, length: 1.8, seed: 74, back: [0.38, 0.28, 0.2], edge: [0.7, 0.58, 0.44] },
  { x: 1.85, z: -0.75, yaw: 1.2, length: 1.8, seed: 75, back: [0.5, 0.4, 0.3], edge: [0.86, 0.78, 0.66] },
  { x: -2.15, z: -0.1, yaw: 1.4, length: 1.7, seed: 76, back: [0.3, 0.21, 0.15], edge: [0.62, 0.5, 0.38] },
  { x: 1.45, z: 0.6, yaw: -0.25, length: 1.65, seed: 77, back: [0.44, 0.33, 0.23], edge: [0.8, 0.7, 0.56] },
  { x: -0.62, z: 1.0, yaw: -0.2, length: 1.35, seed: 78, back: [0.36, 0.26, 0.18], edge: [0.76, 0.65, 0.5] },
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
      // Le bois de chauffage, à portée de main du foyer.
      { model: 'faggot', x: -0.95, z: -0.3, yaw: 1.15, height: 0.21 },
      { model: 'faggot', x: -1.18, z: -0.38, yaw: 1.3, height: 0.2 },
      { model: 'faggot', x: -1.06, z: -0.36, yaw: 1.0, height: 0.19, lift: 0.17 },
      // Ce qu’il reste d’une saison, contre la paroi : des jarres, des sacs vides, les os des derniers repas.
      { model: 'waterJar', x: -1.42, z: -1.75, yaw: 0.4, height: 0.56 },
      { model: 'waterJar', x: -1.02, z: -1.85, yaw: 2.1, height: 0.42 },
      { model: 'seedJar', x: 0.3, z: -2.05, yaw: -0.3, height: 0.44 },
      { model: 'bones', x: 0.5, z: -1.35, yaw: 0.5, height: 0.3 },
      { model: 'packBasket', x: 2.0, z: -1.35, yaw: -0.6, height: 0.66 },
      { model: 'hides', x: -1.95, z: -1.3, yaw: 0.7, height: 0.42 },
    ]),
  },
  scenery: {
    glowing: [MODELS.hearth, MODELS.emberBasket],
    fires: [{ x: 0, z: 0, size: 0.4 }],
    pelts: PELTS,
    // Quelques cailloux plus gros que ceux du sol, hors du foyer et d’Awa.
    forest: scatter(74, 46, 'boulder', { x: [-1.8, 1.8], z: [-1.6, 2] }, [0.018, 0.05], (x, z) => Math.hypot(x, z) > 0.62 && Math.hypot(x - 0.95, z) > 0.45).map((stone) => ({ ...stone, lift: 0.03 })),
  },
};
