import { blend, cliffs, dressed, growTufts, mix, roughNoise, scatter, smoothstep, type CinematicSet, type Placed, type Rgb, type Stream } from './kit';

const GRASS: Rgb = [0.45, 0.52, 0.27];
const OLD_GRASS: Rgb = [0.6, 0.55, 0.33];
const SNOW: Rgb = [0.92, 0.94, 0.96];
const ROCK: Rgb = [0.52, 0.51, 0.48];
const GRAVEL: Rgb = [0.56, 0.52, 0.45];
const TRAIL: Rgb = [0.5, 0.41, 0.3];
const HAZE: Rgb = [0.66, 0.74, 0.82];

const SLOPE = 0.42;
const FALL_EVERY = 12;
const HALF_WIDTH = 2.3;

/** L’axe du torrent. La pente descend vers les x négatifs. */
export function torrentAxis(x: number): number {
  return 3 + 2 * Math.sin(x * 0.09);
}

/** La surface de l’eau descend par paliers : un bassin presque plat, puis une chute. */
export function torrentLevel(x: number): number {
  const steps = x / FALL_EVERY;
  const step = Math.floor(steps);
  const along = steps - step;
  return SLOPE * FALL_EVERY * (step + 0.4 * along + 0.6 * smoothstep(0.74, 0.97, along));
}

/** Où marchent Awa et Tor, en mètres du fil de l’eau, sur la rive de la caméra. */
export const TRAIL_SIDE = 4.5;

function height(x: number, z: number): number {
  const across = z - torrentAxis(x);
  const aside = Math.abs(across);
  const level = torrentLevel(x);
  const rough = (roughNoise(x * 0.22, z * 0.22) - 0.5) * 1.1 * smoothstep(8, 14, aside);
  const bank =
    across > 0
      ? SLOPE * x - 0.5 + 0.05 * Math.max(0, across - 9)
      : SLOPE * x + 0.4 + 0.3 * Math.max(0, aside - 5) + 26 * smoothstep(45, 100, aside) * roughNoise(x * 0.03, z * 0.03);
  const shore = mix(level - 0.9, level + 0.3, smoothstep(HALF_WIDTH * 0.55, HALF_WIDTH * 1.12, aside));
  return mix(shore, bank + rough, smoothstep(HALF_WIDTH * 1.1, 4.4, aside));
}

/** La neige tient encore par plaques, loin de l’eau et du sentier. */
function snowAt(x: number, z: number): number {
  const across = z - torrentAxis(x);
  const away = smoothstep(3.2, 5, Math.abs(across)) * smoothstep(1, 2.4, Math.abs(across - TRAIL_SIDE));
  return smoothstep(0.55, 0.59, roughNoise(x * 0.13 + 4, z * 0.13)) * away;
}

function paint(x: number, z: number, steep: number): Rgb {
  const across = z - torrentAxis(x);
  const grass = blend(GRASS, OLD_GRASS, roughNoise(x * 0.35, z * 0.35));
  const trail = (1 - smoothstep(0.5, 1.1, Math.abs(across - TRAIL_SIDE) + (roughNoise(x, z) - 0.5) * 0.7)) * 0.85;
  const wet = 1 - smoothstep(HALF_WIDTH + 0.1, HALF_WIDTH + 0.9, Math.abs(across) + (roughNoise(x * 0.8, z * 0.8) - 0.5));
  const rock = smoothstep(0.24, 0.36, steep);
  const ground = blend(blend(blend(grass, TRAIL, trail), SNOW, snowAt(x, z)), ROCK, rock * (1 - wet));
  const shore = blend(GRAVEL, ROCK, roughNoise(x * 2.4, z * 2.4));
  return blend(blend(ground, shore, wet), HAZE, smoothstep(45, 115, Math.hypot(x, z)) * 0.7);
}

const STREAM: Stream = Array.from({ length: 361 }, (_, index) => {
  const x = 90 - index * 0.5;
  return { x, y: torrentLevel(x), z: torrentAxis(x), halfWidth: HALF_WIDTH };
});

/** De gros blocs serrent l’eau à chaque chute. */
const FALL_ROCKS: readonly Placed[] = [-3, -2, -1, 0, 1, 2, 3].flatMap((step): Placed[] => {
  const x = (step + 0.88) * FALL_EVERY;
  const z = torrentAxis(x);
  return [
    { model: 'boulder', x: x + 0.6, z: z - 3.1, yaw: step * 1.7, height: 2.5, lift: -0.5 },
    { model: 'boulder', x: x - 1.6, z: z - 3.5, yaw: step * 2.3 + 1, height: 1.9, lift: -0.4 },
    { model: 'boulder', x: x + 0.3, z: z + 3, yaw: step * 1.1 + 2, height: 1.5, lift: -0.4 },
    { model: 'bankRock', x: x - 2, z: z + 2.7, yaw: step * 0.9, height: 0.8, lift: -0.15 },
    { model: 'bankRock', x: x - 1.1, z: z + 0.7, yaw: step * 1.9, height: 0.6, lift: -0.7 },
  ];
});

const clear = (x: number, z: number, far: number): boolean => Math.abs(z - torrentAxis(x)) > far;

export const TORRENT_SLOPE: CinematicSet = {
  name: 'torrent-slope',
  label: 'La pente du torrent',
  origin: { x: 700, z: 0 },
  island: {
    size: 240,
    resolution: 385,
    height,
    paint,
    props: dressed([
      ...FALL_ROCKS,
      ...scatter(21, 34, 'bankRock', { x: [-34, 40], z: [-3, 9] }, [0.35, 0.9], (x, z) => {
        const aside = Math.abs(z - torrentAxis(x));
        return aside > 2.2 && aside < 4.4;
      }),
      ...scatter(22, 26, 'fir', { x: [-45, 55], z: [-34, -5] }, [4.5, 8], (x, z) => clear(x, z, 8) && snowAt(x, z) < 0.5),
      ...scatter(23, 10, 'boulder', { x: [-30, 40], z: [-24, 20] }, [0.8, 1.8], (x, z) => clear(x, z, 9)),
      ...cliffs([
        [-22, -40, 0.1, 18],
        [4, -44, -0.1, 21],
        [30, -40, -0.2, 19],
      ]),
    ]),
  },
  scenery: {
    stream: STREAM,
    tufts: growTufts(24, 9000, { x: [-26, 34], z: [-9, 26] }, [0.16, 0.42], [[0.42, 0.5, 0.22], [0.66, 0.6, 0.34]], (x, z) => {
      const across = z - torrentAxis(x);
      if (Math.abs(across) < 3.2 || Math.abs(across - TRAIL_SIDE) < 0.9 || snowAt(x, z) > 0.2) return 0;
      return smoothstep(0.3, 0.55, roughNoise(x * 0.4 + 2, z * 0.4));
    }),
    forest: scatter(25, 130, 'fir', { x: [-105, 100], z: [-100, -34] }, [6, 10], (x, z) => roughNoise(x * 0.05, z * 0.05) > 0.42),
  },
};
