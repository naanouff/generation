import { blend, dressed, MODELS, roughNoise, scatter, type CinematicSet, type Placed, type Rgb } from './kit';

const EARTH: Rgb = [0.5, 0.39, 0.28];
const WORN: Rgb = [0.36, 0.26, 0.18];

/** La terre battue d’une hutte. */
export const hutFloor = (x: number, z: number): Rgb => blend(EARTH, WORN, roughNoise(x * 1.7, z * 1.7));

/** Des peaux couvrent presque tout le sol : la terre battue ne reste nue qu’autour du foyer, où elles brûleraient. La dernière recouvre les autres. */
export const HIDES: readonly Placed[] = [
  { model: 'aurochsHide', x: -1.7, z: -1.35, yaw: 1.75, height: 0.14 },
  { model: 'aurochsHide', x: 1.95, z: -0.85, yaw: 0.35, height: 0.13 },
  { model: 'aurochsHide', x: 1.4, z: 1.2, yaw: 1.25, height: 0.13 },
  { model: 'deerHide', x: 0.15, z: -1.3, yaw: 1.45, height: 0.095 },
  { model: 'deerHide', x: -1.75, z: -0.1, yaw: 0.35, height: 0.09 },
  { model: 'deerHide', x: -0.72, z: 1.1, yaw: 2.0, height: 0.09 },
  { model: 'sheepHide', x: 1.2, z: 0.05, yaw: 3.64, height: 0.085 },
  { model: 'sheepHide', x: -1.0, z: 0.35, yaw: 2.4, height: 0.075 },
];

export const HUT_INTERIOR: CinematicSet = {
  name: 'hut-interior',
  label: 'L’intérieur de la hutte',
  sheltered: true,
  island: {
    size: 9,
    resolution: 226,
    height: (x, z) => 0.07 * (roughNoise(x * 1.2, z * 1.2) - 0.5),
    paint: hutFloor,
    matter: () => ({ snow: 0, stone: 0.75, haze: 0 }),
    props: dressed([
      { model: 'hearth', x: 0, z: 0, yaw: 0, height: 0.24 },
      { model: 'hutInside', x: -0.7, z: -0.7, yaw: Math.PI / 4, height: 4.8 },
      // La même, un peu plus grande, derrière : elle bouche le jour entre les peaux.
      { model: 'hutInside', x: -0.7, z: -0.7, yaw: Math.PI / 4 + 0.08, height: 5.1 },
      // Le pan de droite ferme la hutte derrière Awa.
      { model: 'hutInside', x: 0.9, z: -1, yaw: -0.4, height: 5 },
      ...HIDES.map((hide, index) => ({ ...hide, lift: index * 0.008 })),
      { model: 'emberBasket', x: 0.42, z: 0.42, yaw: 0.8, height: 0.2 },
      // Le bois de chauffage, à portée de main du foyer.
      { model: 'faggot', x: -0.95, z: -0.3, yaw: 1.15, height: 0.21 },
      { model: 'faggot', x: -1.18, z: -0.38, yaw: 1.3, height: 0.2 },
      { model: 'faggot', x: -1.06, z: -0.36, yaw: 1.0, height: 0.19, lift: 0.17 },
      // Ce qu’il reste d’une saison, contre la paroi : des jarres, des sacs vides, les os des derniers repas.
      { model: 'waterJar', x: -1.42, z: -1.75, yaw: 0.4, height: 0.56 },
      { model: 'waterJar', x: -1.02, z: -1.85, yaw: 2.1, height: 0.42 },
      { model: 'seedJar', x: 0.3, z: -2.05, yaw: -0.3, height: 0.44 },
      { model: 'bones', x: 0.5, z: -1.35, yaw: 0.5, height: 0.3, lift: 0.07 },
      { model: 'packBasket', x: 2.0, z: -1.35, yaw: -0.6, height: 0.66 },
      { model: 'hides', x: -1.95, z: -1.3, yaw: 0.7, height: 0.42 },
    ]),
  },
  scenery: {
    glowing: [MODELS.hearth, MODELS.emberBasket],
    fires: [{ x: 0, z: 0, size: 0.4 }],
    // Le trou à fumée laisse tomber le jour sur les peaux vides, à gauche, loin du feu.
    beam: { from: [-0.5, 2.7, -1.4], to: [-1.25, 0, -0.6], radius: 0.5 },
    // Quelques cailloux plus gros que ceux du sol, hors du foyer et d’Awa.
    forest: scatter(74, 46, 'boulder', { x: [-1.8, 1.8], z: [-1.6, 2] }, [0.018, 0.05], (x, z) => Math.hypot(x, z) > 0.62 && Math.hypot(x - 0.95, z) > 0.45).map((stone) => ({ ...stone, lift: 0.03 })),
  },
};
