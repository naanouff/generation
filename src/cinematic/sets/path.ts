import { blend, dressed, growTufts, roughNoise, scatter, smoothstep, type CinematicSet, type Rgb } from './kit';

const DUST: Rgb = [0.72, 0.6, 0.43];
const DRY_EARTH: Rgb = [0.58, 0.46, 0.31];
const DRY_GRASS: Rgb = [0.68, 0.62, 0.34];
const GRASS: Rgb = [0.52, 0.57, 0.28];

/** À quelle distance du bord du chemin : négatif dessus, positif dans l’herbe. */
function offTrail(x: number, z: number): number {
  return Math.abs(z + 0.25 * Math.sin(x * 0.4)) - 1.15 + (roughNoise(x * 0.9, z * 0.9) - 0.5) * 0.5;
}

function height(x: number, z: number): number {
  const off = Math.max(0, Math.abs(z) - 1);
  return 0.05 * (roughNoise(x * 1.4, z * 1.4) - 0.5) + 0.05 * Math.min(off, 3) + 6 * smoothstep(8, 60, -z) + 0.5 * (roughNoise(x * 0.1, z * 0.1) - 0.5) * smoothstep(3, 10, off);
}

function paint(x: number, z: number): Rgb {
  const trail = blend(DUST, DRY_EARTH, roughNoise(x * 1.9, z * 3.1));
  const meadow = blend(DRY_GRASS, GRASS, smoothstep(0.3, 0.65, roughNoise(x * 0.25, z * 0.25)));
  return blend(trail, meadow, smoothstep(-0.1, 0.45, offTrail(x, z)));
}

const STRAW: readonly [Rgb, Rgb] = [[0.78, 0.68, 0.38], [0.56, 0.58, 0.27]];

export const PATH: CinematicSet = {
  name: 'path',
  label: 'Le chemin',
  origin: { x: 1300, z: 0 },
  island: {
    size: 160,
    resolution: 257,
    height,
    paint,
    props: dressed([
      ...scatter(41, 26, 'pebbles', { x: [-7, 7], z: [-1.6, 1.3] }, [0.025, 0.06]),
      ...scatter(44, 7, 'bankRock', { x: [-6, 6], z: [-2.4, -1.4] }, [0.08, 0.16]),
      { model: 'bankRock', x: -1.05, z: -1.35, yaw: 0.7, height: 0.16 },
      { model: 'bankRock', x: 0.62, z: 0.95, yaw: 2.2, height: 0.07 },
      ...scatter(42, 26, 'bush', { x: [-24, 24], z: [-26, -7] }, [0.8, 1.6]),
      ...scatter(63, 26, 'tree', { x: [-40, 40], z: [-46, -20] }, [6, 9]),
    ]),
  },
  scenery: {
    tufts: [
      ...growTufts(45, 5200, { x: [-14, 14], z: [-16, -1] }, [0.25, 0.7], STRAW, (x, z) => smoothstep(0.15, 0.7, offTrail(x, z)) * smoothstep(0.3, 0.55, roughNoise(x * 0.7, z * 0.7))),
      // Le premier plan, à droite : assez bas pour laisser voir les bottes.
      ...growTufts(46, 90, { x: [0.42, 1.1], z: [0.9, 1.35] }, [0.1, 0.24], STRAW, () => 1),
      ...growTufts(47, 26, { x: [-1.1, -0.75], z: [0.95, 1.3] }, [0.06, 0.14], STRAW, () => 1),
    ],
    forest: scatter(48, 90, 'tree', { x: [-75, 75], z: [-76, -44] }, [7, 11]),
  },
};
