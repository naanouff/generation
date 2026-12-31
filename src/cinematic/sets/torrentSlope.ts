import { blend, cliffs, dressed, growTufts, mix, noise, offRock, rooted, roughNoise, scatter, smoothstep, type CinematicSet, type Matter, type Placed, type Rgb, type Stream } from './kit';

const GRASS: Rgb = [0.36, 0.42, 0.22];
const OLD_GRASS: Rgb = [0.5, 0.46, 0.28];
const SNOW: Rgb = [0.92, 0.94, 0.96];
const ROCK: Rgb = [0.46, 0.45, 0.43];
const GRAVEL: Rgb = [0.5, 0.47, 0.42];
const TRAIL: Rgb = [0.78, 0.69, 0.55];

const WALLS = [
  [38, -30, 0.1, 15],
  [54, -40, -0.2, 21],
  [62, -16, -0.5, 14],
] as const;

const SLOPE = 0.42;
const FALL_EVERY = 12;
const HALF_WIDTH = 2.3;
/** Où l’eau bascule, puis touche le bassin, en part de la distance entre deux chutes. */
const FALL = { foot: 0.8, lip: 0.91 };

/** L’axe du torrent. La pente descend vers les x négatifs. */
export function torrentAxis(x: number): number {
  return 3 + 2 * Math.sin(x * 0.09);
}

/** La surface de l’eau descend par paliers : un bassin presque plat, puis une chute. */
export function torrentLevel(x: number): number {
  const steps = x / FALL_EVERY;
  const step = Math.floor(steps);
  const along = steps - step;
  return SLOPE * FALL_EVERY * (step + 0.35 * along + 0.65 * smoothstep(FALL.foot, FALL.lip, along));
}

/** Où marchent Awa et Tor, en mètres du fil de l’eau, sur la rive de la caméra. */
export const TRAIL_SIDE = 4.5;

/** Le fond de la grande vallée, qui serpente en s’éloignant vers les z négatifs. */
function valleyAxis(away: number): number {
  return -34 + 0.16 * away + 34 * Math.sin(away * 0.0135 + 0.4);
}

/** La vallée où mène le sentier : ses flancs se croisent, puis des cimes la ferment. */
function valley(x: number, z: number): number {
  const away = -z;
  const aside = Math.abs(x - valleyAxis(away));
  const spurs = 0.55 + 0.9 * roughNoise(x * 0.011 + 5, z * 0.011);
  const flanks = (36 + 0.1 * away) * (1 - Math.exp(-Math.max(0, aside - 14) / 85)) * spurs;
  const peaks = smoothstep(300, 420, away) * (18 + 95 * roughNoise(x * 0.0105 + 2, z * 0.0105));
  return -30 - 0.03 * away + flanks + peaks + 1.2 * roughNoise(x * 0.08, z * 0.08);
}

/** L’épaule de la montagne tient l’amont du torrent ; vers l’aval, le sol tombe dans la vallée. */
function farBank(x: number, z: number, aside: number): number {
  const shoulder = SLOPE * x * mix(1, 0.5, smoothstep(15, 70, aside)) + 0.4 + 0.24 * Math.max(0, aside - 5) + 12 * smoothstep(12, 60, aside) * roughNoise(x * 0.05, z * 0.05);
  const open = smoothstep(6, 30, aside) * (1 - smoothstep(12, 105, x - 0.12 * aside));
  return mix(shoulder, valley(x, z), Math.max(open, smoothstep(110, 190, aside)));
}

function height(x: number, z: number): number {
  const across = z - torrentAxis(x);
  const aside = Math.abs(across);
  const level = torrentLevel(x);
  const rough = (roughNoise(x * 0.22, z * 0.22) - 0.5) * 1.1 * smoothstep(8, 14, aside) + 0.16 * (roughNoise(x * 0.9, z * 0.9) - 0.5);
  const nearBank = SLOPE * x - 0.5 + 0.05 * Math.max(0, across - 9) + 0.5 * snowAt(x, z) * smoothstep(6, 9, across);
  // Le sentier est un replat creusé par les pas.
  const trodden = 0.16 * (1 - smoothstep(0.4, 1, Math.abs(across - TRAIL_SIDE)));
  const bank = across > 0 ? nearBank - trodden : farBank(x, z, aside);
  // Le lit suit l’eau d’en bas : au bord d’une chute, il ne perce pas le rideau.
  const bed = torrentLevel(x - 1.6) - 0.9;
  const shore = mix(bed, level + 0.3, smoothstep(HALF_WIDTH * 0.6, HALF_WIDTH * 1.12, aside));
  return mix(shore, bank + rough, smoothstep(HALF_WIDTH * 1.1, 4.1, aside));
}

/** La neige tient encore par plaques, loin de l’eau et du sentier, et partout sur les hauteurs. */
function snowAt(x: number, z: number): number {
  const across = z - torrentAxis(x);
  const away = smoothstep(3.2, 5, Math.abs(across)) * smoothstep(1.3, 2.2, Math.abs(across - TRAIL_SIDE));
  // Au premier plan, une grande langue de neige borde le sentier, comme sur le croquis.
  const tongue = 0.14 * smoothstep(5.5, 8, across);
  const ragged = 0.03 * (noise(x * 3, z * 3) - 0.5);
  // Le fond de la vallée a dégelé : le sentier lointain s’y détache en clair.
  const thawed = smoothstep(35, 55, -z) * (1 - smoothstep(16, 34, Math.abs(x - valleyAxis(-z)) + 12 * (roughNoise(x * 0.09, z * 0.09) - 0.5)));
  return smoothstep(0.52, 0.56, roughNoise(x * 0.13 + 4, z * 0.13) + tongue + ragged) * away * (1 - thawed);
}

/** Combien d’air sépare un point de la caméra, qui longe le torrent. Chaque crête est plus pâle que la précédente. */
function haze(x: number, z: number): number {
  return 0.88 * (1 - Math.exp(-Math.max(0, Math.hypot(x, z - 15) - 45) / 260));
}

const onTrail = (x: number, z: number): number => 1 - smoothstep(0.5, 0.95, Math.abs(z - torrentAxis(x) - TRAIL_SIDE) + (roughNoise(x, z) - 0.5) * 0.5);
const wetAt = (x: number, z: number): number => 1 - smoothstep(HALF_WIDTH + 0.1, HALF_WIDTH + 0.9, Math.abs(z - torrentAxis(x)) + (roughNoise(x * 0.8, z * 0.8) - 0.5));

/** La roche perce où la pente est raide. Au loin, elle ne garde que les arêtes : la neige tient le reste. */
function rockAt(x: number, z: number, steep: number): number {
  const far = smoothstep(40, 90, Math.hypot(x, z));
  const ragged = far * 0.5 * (roughNoise(x * 0.06, z * 0.06 + 9) - 0.5);
  return smoothstep(0.2 + 0.16 * far, 0.34 + 0.24 * far, steep + ragged);
}

function paint(x: number, z: number, steep: number): Rgb {
  const grass = blend(GRASS, OLD_GRASS, roughNoise(x * 0.35, z * 0.35));
  const rock = rockAt(x, z, steep) * (1 - wetAt(x, z));
  const ground = blend(blend(blend(grass, SNOW, snowAt(x, z)), ROCK, rock), TRAIL, onTrail(x, z));
  return blend(ground, blend(GRAVEL, ROCK, roughNoise(x * 2.4, z * 2.4)), wetAt(x, z));
}

function matter(x: number, z: number, steep: number): Matter {
  const rock = rockAt(x, z, steep);
  return {
    snow: snowAt(x, z) * (1 - rock) * (1 - wetAt(x, z)),
    stone: Math.max(0.12, 0.65 * onTrail(x, z), wetAt(x, z)),
    haze: haze(x, z),
  };
}

const STREAM: Stream = Array.from({ length: 1001 }, (_, index) => {
  const x = 100 - index * 0.16;
  return { x, y: torrentLevel(x), z: torrentAxis(x), halfWidth: HALF_WIDTH };
});

/** Le sentier repart au loin, d’un flanc à l’autre de la vallée, vers le col. Il s’élargit pour rester visible. */
const FAR_TRAIL: Stream = Array.from({ length: 170 }, (_, index) => {
  const away = 60 + index * 2;
  const x = valleyAxis(away) + 10 * Math.sin(away * 0.045);
  return { x, y: height(x, -away) + 0.5, z: -away, halfWidth: 0.9 + away * 0.0065 };
});

/** Les chutes que la caméra peut voir, de l’aval vers l’amont. */
const FALLS = [-2, -1, 0, 1, 2, 3, 4];

/** De gros blocs serrent l’eau à chaque chute, et l’un d’eux la fend. */
const FALL_ROCKS: readonly Placed[] = FALLS.flatMap((step): Placed[] => {
  const x = (step + FALL.lip) * FALL_EVERY;
  const z = torrentAxis(x);
  return [
    { model: 'boulder', x: x + 0.3, z: z - 3.2, yaw: step * 1.7, height: 1.9, lift: -0.4 },
    { model: 'boulder', x: x - 1.9, z: z - 3.5, yaw: step * 2.3 + 1, height: 1.2, lift: -0.2 },
    { model: 'boulder', x: x + 0.2, z: z + 2.9, yaw: step * 1.1 + 2, height: 1.3, lift: -0.4 },
    { model: 'bankRock', x: x - 2.4, z: z + 2.7, yaw: step * 0.9, height: 0.9, lift: -0.15 },
    { model: 'boulder', x: x - 0.1, z: z + 0.5, yaw: step * 1.9, height: 0.7, lift: 0.5 },
    { model: 'bankRock', x: x - 3, z: z - 0.9, yaw: step * 2.7, height: 0.7, lift: 0.5 },
  ];
});

const clear = (x: number, z: number, far: number): boolean => Math.abs(z - torrentAxis(x)) > far;

export const TORRENT_SLOPE: CinematicSet = {
  name: 'torrent-slope',
  label: 'La pente du torrent',
  // Loin des autres îlots : celui-ci porte toute une vallée.
  origin: { x: 700, z: -1000 },
  island: {
    size: 1000,
    resolution: 481,
    focus: { x: 6, z: 4, fine: 0.09 },
    height,
    paint,
    matter,
    props: dressed([
      ...FALL_ROCKS,
      ...scatter(21, 34, 'bankRock', { x: [-34, 40], z: [-3, 9] }, [0.35, 0.9], (x, z) => {
        const across = z - torrentAxis(x);
        return Math.abs(across) > 2.3 && Math.abs(across) < 3.5;
      }),
      // Des pierres bordent le sentier du côté de la pente.
      ...scatter(26, 40, 'bankRock', { x: [-24, 36], z: [6, 12] }, [0.18, 0.42], (x, z) => {
        const beside = Math.abs(z - torrentAxis(x) - TRAIL_SIDE);
        return beside > 0.95 && beside < 1.35;
      }),
      ...scatter(22, 22, 'fir', { x: [-20, 60], z: [-34, -5] }, [4.5, 8], (x, z) => clear(x, z, 8) && snowAt(x, z) < 0.5 && offRock(x, z, WALLS)),
      // Le sapin de droite, au bord du sentier d’amont, et des pierres dans la neige du premier plan.
      { model: 'fir', x: 15.6, z: 11.9, yaw: 1.2, height: 4.6 },
      { model: 'fir', x: 28.5, z: 11.8, yaw: 3.4, height: 4.4 },
      { model: 'boulder', x: 8.6, z: 11.2, yaw: 0.8, height: 0.9, lift: -0.3 },
      { model: 'bankRock', x: 9.7, z: 11.5, yaw: 2.1, height: 0.5, lift: -0.1 },
      { model: 'boulder', x: 1.6, z: 10.8, yaw: 2.9, height: 0.8, lift: -0.3 },
      { model: 'bankRock', x: -1.2, z: 9.7, yaw: 0.4, height: 0.45, lift: -0.1 },
      ...scatter(23, 10, 'boulder', { x: [-30, 40], z: [-24, 20] }, [0.8, 1.8], (x, z) => clear(x, z, 9)),
      ...cliffs(WALLS).map((wall) => rooted(wall, height)),
    ]),
  },
  scenery: {
    stream: STREAM,
    trail: FAR_TRAIL,
    sprays: FALLS.slice(1, 6).flatMap((step) => {
      const x = (step + FALL.foot) * FALL_EVERY - 0.2;
      return [-1.1, 1].map((side) => ({ x, y: torrentLevel(x) + 0.1, z: torrentAxis(x) + side }));
    }),
    tufts: growTufts(24, 9000, { x: [-26, 34], z: [-9, 26] }, [0.14, 0.36], [[0.36, 0.42, 0.2], [0.56, 0.5, 0.3]], (x, z) => {
      const across = z - torrentAxis(x);
      if (Math.abs(across) < 3 || Math.abs(across - TRAIL_SIDE) < 0.85 || snowAt(x, z) > 0.2) return 0;
      // L’herbe est plus drue au bord du sentier : c’est elle qui le dessine.
      return Math.max(smoothstep(0.3, 0.55, roughNoise(x * 0.4 + 2, z * 0.4)), 0.9 * (1 - smoothstep(1.1, 1.7, Math.abs(across - TRAIL_SIDE))));
    }),
    forest: scatter(25, 620, 'fir', { x: [-190, 170], z: [-330, -34] }, [6, 11], (x, z) => {
      return roughNoise(x * 0.022, z * 0.022) > 0.46 && Math.abs(x - valleyAxis(-z)) > 16 && clear(x, z, 30) && offRock(x, z, WALLS);
    }).map((tree) => ({ ...tree, pale: haze(tree.x, tree.z) })),
  },
};
