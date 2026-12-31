import { blend, dressed, growTufts, roughNoise, scatter, smoothstep, type CinematicSet, type Placed, type Rgb } from './kit';

const LITTER: Rgb = [0.42, 0.33, 0.19];
const MOSS: Rgb = [0.36, 0.42, 0.2];
const TRODDEN: Rgb = [0.5, 0.41, 0.29];

/** Le décor se compose comme le croquis : `right`, vers la droite de l’image ; `far`, vers le fond. Awa et Tor sont au milieu. */
const FAR = { x: -0.943, z: 0.332 };
export function inPicture(right: number, far: number): { x: number; z: number } {
  return { x: far * FAR.x - right * FAR.z, z: far * FAR.z + right * FAR.x };
}

function toPicture(x: number, z: number): { right: number; far: number } {
  return { right: -x * FAR.z + z * FAR.x, far: x * FAR.x + z * FAR.z };
}

/** Le recul de la caméra au début du plan. */
const EYE_BACK = 2.6;
/** Le soleil est un peu à droite de l’axe : jusqu’à lui, un couloir reste ouvert entre les troncs. */
function towardSunset(x: number, z: number, margin = 0): boolean {
  const { right, far } = toPicture(x, z);
  return far > 2 && Math.abs(right - 0.15 * (far + EYE_BACK)) < 1.6 + 0.07 * far + margin;
}

/** Devant l’image, et autour d’Awa et Tor, rien ne pousse au hasard. */
function inFrame(x: number, z: number): boolean {
  const { right, far } = toPicture(x, z);
  return far > -9 && far < 5 && Math.abs(right) < 5;
}

function height(x: number, z: number): number {
  const away = Math.hypot(x, z);
  const hills = towardSunset(x, z, 6) ? 2 : 6;
  return 0.03 * (roughNoise(x * 1.3, z * 1.3) - 0.5) + 0.6 * (roughNoise(x * 0.12, z * 0.12) - 0.5) * smoothstep(3, 10, away) + hills * smoothstep(28, 65, away);
}

function paint(x: number, z: number): Rgb {
  const ground = blend(LITTER, MOSS, smoothstep(0.35, 0.6, roughNoise(x * 0.5, z * 0.5)));
  return blend(ground, TRODDEN, (1 - smoothstep(1.1, 2.4, Math.hypot(x, z))) * 0.85);
}

const set = (model: Placed['model'], right: number, far: number, yaw: number, size: number, lift = 0): Placed => ({ model, ...inPicture(right, far), yaw, height: size, lift });

export const FOREST_DUSK: CinematicSet = {
  name: 'forest-dusk',
  label: 'La halte en forêt',
  // Rasant, face à la caméra : Awa et Tor sont à contre-jour.
  sun: { pitchDeg: -13, yawDeg: -79, color: [1, 0.55, 0.26], intensity: 3.4 },
  island: {
    size: 150,
    resolution: 241,
    height,
    paint,
    matter: () => ({ snow: 0, stone: 0.25, haze: 0 }),
    focus: { x: 0, z: 0, fine: 0.06 },
    props: dressed([
      // Le rocher de la halte, derrière Awa, et ses deux voisins.
      set('boulder', -0.6, 3, 1.95, 2, -0.2),
      set('boulder', 0.85, 3.9, 0.6, 1.2, -0.15),
      set('boulder', 2.6, 2, 1.4, 0.95, -0.12),
      // Le grand arbre de gauche, et la racine d’un autre au premier plan.
      set('tree', -2.35, 1.4, 1.2, 8),
      set('tree', -1.95, -0.75, 2.6, 7, -0.1),
      set('bush', -1.55, 0.35, 0.4, 0.36),
      set('bush', -3.4, 3, 2, 1),
      // À droite, les taillis puis les troncs.
      set('bush', 3.1, 3.4, 1, 1.2),
      set('bush', 1.75, -0.55, 0.7, 0.34),
      set('tree', 4.7, 6.2, 0.2, 10),
      set('tree', 5.4, 3.8, 2.2, 10),
      set('tree', -1.6, 8, 0.9, 10),
      set('boulder', -0.95, -0.25, 0.4, 0.14, -0.04),
      set('boulder', -1.2, 0.2, 1.9, 0.2, -0.05),
      set('boulder', 0.3, 0.75, 2.4, 0.1, -0.03),
      ...scatter(31, 60, 'tree', { x: [-42, 14], z: [-32, 32] }, [8, 13], (x, z) => Math.hypot(x, z) > 7 && !towardSunset(x, z) && !inFrame(x, z)),
      ...scatter(32, 34, 'bush', { x: [-24, 6], z: [-20, 20] }, [0.7, 1.4], (x, z) => Math.hypot(x, z) > 4.5 && !inFrame(x, z)),
      { ...set('axe', 1.18, -0.4, 2.3, 0.75), tilt: Math.PI / 2 },
    ]),
  },
  scenery: {
    tufts: growTufts(34, 5200, { x: [-16, 6], z: [-12, 12] }, [0.08, 0.3], [[0.3, 0.42, 0.15], [0.5, 0.48, 0.22]], (x, z) =>
      smoothstep(1, 2.6, Math.hypot(x, z)) * smoothstep(0.35, 0.6, roughNoise(x * 0.6, z * 0.6)) * (toPicture(x, z).far < -0.9 ? 0 : 1)
    ),
    forest: [
      ...scatter(35, 90, 'tree', { x: [-62, -22], z: [-58, 58] }, [9, 14], (x, z) => !towardSunset(x, z)),
      ...scatter(36, 70, 'boulder', { x: [-3, 2], z: [-2.5, 2.5] }, [0.02, 0.06], (x, z) => Math.hypot(x, z) > 0.8).map((stone) => ({ ...stone, lift: 0.02 })),
    ],
  },
};
