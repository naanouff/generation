import { blend, dressed, growTufts, MODELS, roughNoise, scatter, smoothstep, type CinematicSet, type Rgb } from './kit';

const LITTER: Rgb = [0.42, 0.33, 0.19];
const MOSS: Rgb = [0.36, 0.42, 0.2];
const TRODDEN: Rgb = [0.47, 0.38, 0.26];

function height(x: number, z: number): number {
  return 0.6 * (roughNoise(x * 0.12, z * 0.12) - 0.5) * smoothstep(3, 10, Math.hypot(x, z)) + 7 * smoothstep(28, 65, Math.hypot(x, z));
}

function paint(x: number, z: number): Rgb {
  const ground = blend(LITTER, MOSS, smoothstep(0.35, 0.6, roughNoise(x * 0.5, z * 0.5)));
  return blend(ground, TRODDEN, (1 - smoothstep(1.4, 2.8, Math.hypot(x - 0.6, z))) * 0.8);
}

/** Le couchant, vu entre les troncs : un couloir reste ouvert vers lui. */
function towardSunset(x: number, z: number): boolean {
  return x < -3 && Math.abs(z + 0.2 * x - 0.4) < 1.7 - 0.12 * x;
}

/** La caméra regarde vers les x négatifs, là où le soleil se couche. */
function inFrame(x: number, z: number): boolean {
  return x > -2.5 && x < 9 && Math.abs(z) < 4.5;
}

export const FOREST_DUSK: CinematicSet = {
  name: 'forest-dusk',
  label: 'La halte en forêt',
  origin: { x: 1000, z: 0 },
  // Rasant, face à la caméra : Awa et Tor sont à contre-jour.
  sun: { pitchDeg: -17, yawDeg: -79, color: [1, 0.55, 0.26], intensity: 3 },
  island: {
    size: 150,
    resolution: 161,
    height,
    paint,
    props: dressed([
      { model: 'boulder', x: -2.7, z: 1.5, yaw: 0.6, height: 2.1, lift: -0.2 },
      { model: 'boulder', x: -3.1, z: -0.6, yaw: 2.6, height: 1, lift: -0.15 },
      { model: 'boulder', x: -1.6, z: -3.4, yaw: 1.4, height: 0.7, lift: -0.1 },
      // Le grand arbre du premier plan, et ses racines.
      { model: 'tree', x: -0.9, z: 3.7, yaw: 1.2, height: 10 },
      { model: 'stump', x: -0.9, z: 3.7, yaw: 0.3, height: 1.1, lift: -0.45 },
      { model: 'tree', x: -4.6, z: -3.9, yaw: 0.2, height: 11 },
      { model: 'bush', x: -2.6, z: -2.9, yaw: 1, height: 1 },
      { model: 'bush', x: -2.2, z: 3.6, yaw: 2, height: 1.1 },
      ...scatter(31, 60, 'tree', { x: [-42, 14], z: [-32, 32] }, [8, 13], (x, z) => Math.hypot(x, z) > 7 && !towardSunset(x, z) && !inFrame(x, z)),
      ...scatter(32, 34, 'bush', { x: [-24, 6], z: [-20, 20] }, [0.7, 1.4], (x, z) => Math.hypot(x, z) > 4.5 && !inFrame(x, z)),
      ...scatter(33, 5, 'stump', { x: [-14, 4], z: [-12, 12] }, [0.4, 0.6], (x, z) => Math.hypot(x, z) > 5 && !inFrame(x, z)),
      { model: 'emberBasket', x: 0.62, z: 0.66, yaw: 0, height: 0.2 },
      { model: 'axe', x: 1.3, z: -1.55, yaw: 0.9, height: 0.8, tilt: Math.PI / 2 },
      { model: 'faggot', x: 0.45, z: -1.75, yaw: 0.5, height: 0.17 },
    ]),
  },
  scenery: {
    glowing: [MODELS.emberBasket],
    tufts: growTufts(34, 3600, { x: [-16, 6], z: [-12, 12] }, [0.14, 0.42], [[0.3, 0.42, 0.15], [0.5, 0.48, 0.22]], (x, z) =>
      smoothstep(1.9, 3.4, Math.hypot(x - 0.6, z)) * smoothstep(0.35, 0.6, roughNoise(x * 0.6, z * 0.6)) * (x > 2.6 && Math.abs(z) < 1.6 ? 0 : 1)
    ),
    forest: scatter(35, 90, 'tree', { x: [-62, -22], z: [-58, 58] }, [9, 14], (x, z) => !towardSunset(x, z)),
  },
};
