import { blend, cliffs, dressed, growTufts, mix, noise, rooted, roughNoise, scatter, smoothstep, type CinematicSet, type Placed, type Print, type Rgb } from './kit';

const SNOW: Rgb = [0.93, 0.94, 0.96];
const SNOW_HOLLOW: Rgb = [0.8, 0.85, 0.92];
const HAZE: Rgb = [0.74, 0.8, 0.88];

/** Le fond de la vallée serpente et se resserre vers les cimes. */
function axis(z: number): number {
  return z < 0 ? 9 * Math.sin(-z * 0.024) : 0;
}

/** Combien de mètres un point est monté sur le flanc, compté du bord du fond. */
function flank(x: number, z: number): number {
  return Math.max(0, Math.abs(x - axis(z)) - (14 - 8 * smoothstep(12, 95, -z)));
}

/** La plateforme du premier plan, à gauche : un bord au fond, un bord rocheux à droite, qui se coupent en pointe. */
const LEDGE_TOP = 11.5;
function onLedge(x: number, z: number): number {
  const ragged = 0.8 * (roughNoise(x * 0.4, z * 0.4) - 0.5);
  return smoothstep(-0.6, 1.2, z - 0.4 * x - 31.3 + ragged) * smoothstep(-0.6, 1.2, 4.9 - 0.95 * x - 0.32 * z + ragged);
}

/** Une butte de neige : son sommet, sa hauteur, sa largeur. */
function mound(x: number, z: number, [atX, atZ, top, spread]: readonly [number, number, number, number]): number {
  return top * Math.exp(-((x - atX) ** 2 + (z - atZ) ** 2) / spread);
}

/** Les pistes battues entre les huttes. La première est celle d’Awa, de sa porte à Tor, puis vers la sortie du camp. */
const TRACKS: ReadonlyArray<readonly (readonly [number, number])[]> = [
  [[4.4, 7.4], [3.7, 8.4], [2.1, 10.4], [0.4, 12.6], [-1.5, 17]],
  [[4.2, 7.6], [0.5, 5.2], [-2.6, 1.6], [-8, -1]],
  [[-0.5, 4.4], [0.6, -1.5], [1.2, -6.6]],
];

/** Le point le plus proche sur une piste : sa distance, et les mètres parcourus jusqu’à lui. */
function onTrack(x: number, z: number, track: readonly (readonly [number, number])[]): { aside: number; along: number } {
  let best = { aside: Infinity, along: 0 };
  let run = 0;
  for (let index = 1; index < track.length; index += 1) {
    const [[ax, az], [bx, bz]] = [track[index - 1]!, track[index]!];
    const [dx, dz] = [bx - ax, bz - az];
    const length = Math.hypot(dx, dz);
    const share = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / length ** 2));
    const [ox, oz] = [x - ax - dx * share, z - az - dz * share];
    const aside = Math.hypot(ox, oz) * Math.sign(ox * dz - oz * dx || 1);
    if (Math.abs(aside) < Math.abs(best.aside)) best = { aside, along: run + share * length };
    run += length;
  }
  return best;
}

/** Des pas isolés, hors des pistes : quelqu’un est allé voir les huttes tombées, et Tor est venu s’asseoir là. */
const WALKS: ReadonlyArray<readonly (readonly [number, number])[]> = [
  [[-4.6, 5.9], [-3.4, 8.2], [-1.4, 9.9], [0.1, 10.7]],
  [[2.6, 9.6], [2.9, 11.2], [2.3, 13.2], [2.9, 16]],
  [[-3.2, 7.9], [-1.6, 5.4], [0.9, 2.2]],
];
const STRIDE = 0.62;

/** Un pas tous les 62 cm, une fois à gauche, une fois à droite, un peu de travers. */
function stepsAlong(path: readonly (readonly [number, number])[], seed: number): Print[] {
  const prints: Print[] = [];
  let left = 0;
  for (let index = 1; index < path.length; index += 1) {
    const [[ax, az], [bx, bz]] = [path[index - 1]!, path[index]!];
    const length = Math.hypot(bx - ax, bz - az);
    const [dx, dz] = [(bx - ax) / length, (bz - az) / length];
    for (; left < length; left += STRIDE) {
      const count = prints.length;
      const side = (count % 2 === 0 ? 0.13 : -0.13) + 0.06 * (noise(count * 1.7, seed) - 0.5);
      prints.push({ x: ax + dx * left + dz * side, z: az + dz * left - dx * side, yaw: Math.atan2(dx, dz) + 0.35 * (noise(count * 2.3, seed + 5) - 0.5) + Math.sign(side) * 0.1 });
    }
    left -= length;
  }
  return prints;
}

/** La neige du camp de près : des congères et des pistes tassées. En mètres. */
function campSnow(x: number, z: number): number {
  const near = 1 - smoothstep(16, 26, Math.hypot(x, z - 4));
  if (near === 0) return 0;
  const drifts = 0.34 * (roughNoise(x * 0.55 + 3, z * 0.55) - 0.5) + 0.1 * (noise(x * 2.1, z * 2.1) - 0.5);
  let ground = drifts;
  for (const track of TRACKS) {
    const { aside, along } = onTrack(x, z, track);
    const away = Math.abs(aside + 0.25 * (noise(along * 0.8, 3) - 0.5));
    // La neige foulée se creuse, et déborde en bourrelets de chaque côté.
    ground = mix(ground, -0.13, 1 - smoothstep(0.25, 0.62, away));
    ground += 0.09 * Math.exp(-(((away - 0.72) / 0.2) ** 2));
  }
  // Le vent entasse la neige contre les huttes.
  for (const hut of HUTS) {
    const around = Math.hypot(x - hut.x, z - hut.z) - hut.height * 0.62;
    const door = smoothstep(0.7, 1.5, Math.hypot(x - 4.4, z - 7.4));
    ground += 0.28 * Math.exp(-((around / 0.55) ** 2)) * door * (0.5 + noise(x * 1.3, z * 1.3));
  }
  return ground * near;
}

/** Une vallée étroite de haute montagne : deux flancs raides, un fond qui monte, des cimes au bout. */
function height(x: number, z: number): number {
  const side = flank(x, z);
  const slopes = 46 * (1 - Math.exp(-side / 52)) + 5 * (roughNoise(x * 0.07, z * 0.07) - 0.4) * smoothstep(0, 22, side);
  const bottom = 0.06 * Math.max(0, -z - 14) + 0.5 * (roughNoise(x * 0.12, z * 0.12) - 0.5);
  const peaks = smoothstep(88, 150, -z) * (6 + 40 * roughNoise(x * 0.022 + 3, z * 0.022));
  // Deux buttes portent les sapins du premier plan, de chaque côté du camp.
  const ground = slopes + bottom + peaks + campSnow(x, z) + mound(x, z, [-16, 20, 7, 60]) + mound(x, z, [13, 23, 7, 60]);
  return mix(ground, LEDGE_TOP + 0.6 * (roughNoise(x * 0.25, z * 0.25) - 0.5), onLedge(x, z));
}

/** Le sol n’est que neige : sa grille est trop large pour un bord de roche net. La roche vient des modèles. */
function paint(x: number, z: number): Rgb {
  return blend(blend(SNOW, SNOW_HOLLOW, roughNoise(x * 0.07 + 9, z * 0.07) * 0.6), HAZE, smoothstep(55, 150, Math.hypot(x, z)) * 0.8);
}

/** Trois huttes ont cédé sous l’hiver. Celle d’Awa, la plus grande, tient encore et fume. */
const AWA_HUT = { x: 5.2, z: 5.6 };
const HUTS: readonly Placed[] = [
  { model: 'hut2', ...AWA_HUT, yaw: -0.75, height: 3.4 },
  { model: 'hut1', x: -9.5, z: -2.5, yaw: 1.1, height: 2.6 },
  { model: 'hut3', x: 1.2, z: -8.5, yaw: 0.1, height: 2.6 },
  { model: 'fallenHut', x: -4.2, z: -8.2, yaw: 0.6, height: 2.1 },
  { model: 'fallenHut', x: -5.4, z: 4.4, yaw: 2.4, height: 1.9 },
  { model: 'fallenHut', x: 9.6, z: -5.2, yaw: -1.8, height: 2 },
];

/** Des contreforts de roche sur les deux flancs, séparés par des couloirs de neige. */
const WALLS: ReadonlyArray<readonly [number, number, number, number]> = [
  [-27, 4, 1.35, 17],
  [-22, -20, 1.2, 14],
  [-39, -27, 1, 20],
  [-14, -52, 1.25, 13],
  [-33, -62, 1, 21],
  [28, 0, -1.1, 16],
  [40, -20, -0.9, 21],
  [30, -34, -1.25, 15],
  [35, -60, -1, 18],
  [-20, -84, 1.1, 18],
  [22, -88, -1, 20],
];

/** Le bord rocheux de la plateforme, tourné vers la caméra : deux gradins posés sur un pan plus haut. */
const LEDGE_ROCKS: readonly Placed[] = (
  [
    [-5.4, 31, 1, 4.4, 7],
    [-4.2, 32.6, 0.8, 3.6, 5.6],
    [-8.4, 34.5, 1, 9.6, 0.8],
  ] as const
).map(([x, z, yaw, tall, foot]) => ({ model: 'cliff', x, z, yaw, height: tall, lift: foot - height(x, z) }));

/** Comme sur le croquis : un grand sapin sur la plateforme, trois en file derrière elle, une pente de sapins à droite. */
const FOREGROUND: readonly Placed[] = [
  { model: 'fir', x: -11.9, z: 28.7, yaw: 0.4, height: 5.4 },
  { model: 'boulder', x: -9.8, z: 28.9, yaw: 1.2, height: 0.5 },
  { model: 'boulder', x: -8.4, z: 32.3, yaw: 3.1, height: 0.5 },
  { model: 'fir', x: -12.8, z: 22, yaw: 2.1, height: 8.5 },
  { model: 'fir', x: -11.8, z: 19, yaw: 4, height: 6.9 },
  { model: 'fir', x: -11, z: 16, yaw: 5.2, height: 6 },
  { model: 'fir', x: 7.1, z: 22, yaw: 0.2, height: 10 },
  { model: 'fir', x: 7.8, z: 16, yaw: 3.2, height: 6.9 },
  { model: 'fir', x: 4, z: 21, yaw: 1.3, height: 8 },
  { model: 'fir', x: 1.9, z: 20, yaw: 5, height: 5.2 },
  { model: 'fir', x: 0.7, z: 21.4, yaw: 2.6, height: 4.8 },
  { model: 'fir', x: -1.1, z: 23, yaw: 0.9, height: 5 },
  { model: 'fir', x: 13, z: 17, yaw: 4.4, height: 8 },
  { model: 'boulder', x: 13.6, z: 1.6, yaw: 0.8, height: 1.3 },
  { model: 'boulder', x: -11.5, z: 6.5, yaw: 2.8, height: 1 },
  { model: 'hearth', x: -1.4, z: -1.8, yaw: 0.3, height: 0.35 },
];

export const MOUNTAIN_CAMP: CinematicSet = {
  name: 'mountain-camp',
  label: 'Le camp de la montagne',
  origin: { x: 400, z: 0 },
  island: {
    size: 320,
    resolution: 441,
    // Le plan 3 se joue autour de Tor, à ras de neige.
    focus: { x: 1.5, z: 9, fine: 0.075 },
    height,
    paint,
    matter: () => ({ snow: 1, stone: 0, haze: 0 }),
    props: dressed([
      ...HUTS,
      ...FOREGROUND,
      ...scatter(11, 46, 'fir', { x: [-46, 46], z: [-70, 0] }, [5, 10], (x, z) => flank(x, z) > 1.5 && flank(x, z) < 26),
      ...scatter(12, 14, 'boulder', { x: [-26, 26], z: [-50, 26] }, [0.7, 2], (x, z) => Math.hypot(x, z) > 13 && z < 12),
      // Des pierres percent la neige autour de Tor et de la porte.
      { model: 'boulder', x: -3.4, z: 9.2, yaw: 0.7, height: 0.7, lift: -0.25 },
      { model: 'boulder', x: -4.4, z: 8.3, yaw: 2.4, height: 0.45, lift: -0.14 },
      { model: 'bankRock', x: 4.9, z: 9.6, yaw: 1.4, height: 0.32, lift: -0.08 },
      { model: 'bankRock', x: 2.2, z: 6.4, yaw: 0.3, height: 0.26, lift: -0.06 },
      // La hache de Tor, couchée près de lui.
      { model: 'axe', x: 1.5, z: 11.7, yaw: 0.35, height: 0.85, tilt: Math.PI / 2, shot: 'intro-03' },
      ...cliffs(WALLS).map((wall) => rooted(wall, height)),
      ...LEDGE_ROCKS,
    ]),
  },
  scenery: {
    // L’herbe morte dépasse où la neige est mince.
    tufts: growTufts(14, 1500, { x: [-12, 12], z: [-8, 14] }, [0.07, 0.17], [[0.5, 0.42, 0.28], [0.68, 0.6, 0.44]], (x, z) => {
      const trodden = Math.min(...TRACKS.map((track) => Math.abs(onTrack(x, z, track).aside)));
      if (trodden < 0.8 || Math.hypot(x - 0.35, z - 11) < 0.9 || HUTS.some((hut) => Math.hypot(x - hut.x, z - hut.z) < hut.height * 0.8)) return 0;
      return smoothstep(0.55, 0.68, roughNoise(x * 0.7 + 5, z * 0.7));
    }),
    smokes: [{ ...AWA_HUT, lift: 3.4, blown: true }],
    prints: [...TRACKS, ...WALKS].flatMap((path, index) => stepsAlong(path, index * 11)),
    forest: scatter(13, 150, 'fir', { x: [-85, 85], z: [-125, -20] }, [6, 11], (x, z) => flank(x, z) > (z < -55 ? 3 : 12) && roughNoise(x * 0.05, z * 0.05) > 0.45),
  },
};
