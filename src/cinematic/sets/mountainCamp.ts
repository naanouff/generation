import { hutFloor } from './hutInterior';
import { blend, cliffs, dressed, growTufts, mix, noise, offRock, rooted, roughNoise, scatter, smoothstep, type CinematicSet, type Placed, type Rgb } from './kit';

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

/** La seule piste du camp : celle d’Awa, du fond de sa hutte à Tor. La tempête a recouvert les autres. */
const TRACK: readonly (readonly [number, number])[] = [[5, 5.8], [3.6, 7.3], [2.1, 10.4]];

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

/** La neige du camp de près : des congères et des pistes tassées. En mètres. */
function campSnow(x: number, z: number): number {
  const near = 1 - smoothstep(16, 26, Math.hypot(x, z - 4));
  if (near === 0) return 0;
  const drifts = 0.34 * (roughNoise(x * 0.55 + 3, z * 0.55) - 0.5) + 0.1 * (noise(x * 2.1, z * 2.1) - 0.5);
  let ground = drifts;
  const { aside, along } = onTrack(x, z, TRACK);
  const away = Math.abs(aside + 0.25 * (noise(along * 0.8, 3) - 0.5));
  // La neige foulée se creuse, et déborde en bourrelets de chaque côté.
  ground = mix(ground, -0.13, 1 - smoothstep(0.25, 0.62, away));
  ground += 0.09 * Math.exp(-(((away - 0.72) / 0.2) ** 2));
  // Le vent entasse la neige contre les huttes.
  for (const hut of HUTS) {
    const around = Math.hypot(x - hut.x, z - hut.z) - hut.height * 0.62;
    const door = smoothstep(0.9, 1.9, Math.hypot(x - THRESHOLD.x, z - THRESHOLD.z));
    ground += 0.28 * Math.exp(-((around / 0.55) ** 2)) * door * (0.5 + noise(x * 1.3, z * 1.3));
  }
  return mix(-0.13, ground, smoothstep(0.7, 1.9, Math.hypot(x - THRESHOLD.x, z - THRESHOLD.z))) * near;
}

/** Une vallée étroite de haute montagne : deux flancs raides, un fond qui monte, des cimes au bout. */
function snowfield(x: number, z: number): number {
  const side = flank(x, z);
  const slopes = 46 * (1 - Math.exp(-side / 52)) + 5 * (roughNoise(x * 0.07, z * 0.07) - 0.4) * smoothstep(0, 22, side);
  const bottom = 0.06 * Math.max(0, -z - 14) + 0.5 * (roughNoise(x * 0.12, z * 0.12) - 0.5);
  const peaks = smoothstep(88, 150, -z) * (6 + 40 * roughNoise(x * 0.022 + 3, z * 0.022));
  // Deux buttes portent les sapins du premier plan, de chaque côté du camp.
  const ground = slopes + bottom + peaks + campSnow(x, z) + mound(x, z, [-16, 20, 7, 60]) + mound(x, z, [13, 23, 7, 60]);
  return mix(ground, LEDGE_TOP + 0.6 * (roughNoise(x * 0.25, z * 0.25) - 0.5), onLedge(x, z));
}

function height(x: number, z: number): number {
  const inside = indoorsShare(x, z);
  const open = snowfield(x, z);
  return inside > 0 ? mix(open, HUT_FLOOR + 0.04 * (roughNoise(x * 1.2, z * 1.2) - 0.5), inside) : open;
}

/** Le sol n’est que neige, sauf sous le toit d’Awa : sa grille est trop large pour un bord de roche net. La roche vient des modèles. */
function paint(x: number, z: number): Rgb {
  const snow = blend(blend(SNOW, SNOW_HOLLOW, roughNoise(x * 0.07 + 9, z * 0.07) * 0.6), HAZE, smoothstep(55, 150, Math.hypot(x, z)) * 0.8);
  return blend(snow, hutFloor(x, z), indoorsShare(x, z));
}

/** Trois huttes ont cédé sous l’hiver. Celle d’Awa, la plus grande, tient encore et fume. */
const AWA_HUT = { x: 5.2, z: 5.6 };
/** La pièce : la neige s’arrête sur son seuil, et le vent en pousse un peu dedans. */
const ROOM = { ...AWA_HUT, radius: 3 };
function indoorsShare(x: number, z: number): number {
  const away = Math.hypot(x - ROOM.x, z - ROOM.z);
  return away > 4 ? 0 : 1 - smoothstep(ROOM.radius - 0.15, ROOM.radius + 0.15, away + 0.5 * (roughNoise(x * 1.6, z * 1.6) - 0.5));
}
/** Son foyer, d’où Awa a pris la dernière braise. */
const AWA_HEARTH = { x: 4.55, z: 5 };
/** Le seuil : on n’y laisse pas la neige s’entasser. */
const THRESHOLD = { x: 3.5, z: 7.4 };
const AT_HOME: readonly Placed[] = [
  { model: 'hearth', ...AWA_HEARTH, yaw: 0.4, height: 0.24 },
  { model: 'deerHide', x: 3.45, z: 5.75, yaw: 0.9, height: 0.09 },
  { model: 'aurochsHide', x: 5.75, z: 4.6, yaw: 2.4, height: 0.11 },
  { model: 'aurochsHide', x: 4.3, z: 3.85, yaw: 1.5, height: 0.13 },
  // Ce qu’ils laissent : des peaux en tas et une jarre, contre le fond.
  { model: 'hides', x: 4.1, z: 3.5, yaw: 0.3, height: 0.5 },
  { model: 'hides', x: 5.35, z: 3.45, yaw: 1.9, height: 0.42 },
  { model: 'waterJar', x: 4.85, z: 3.4, yaw: 0.4, height: 0.5 },
];
const HUTS: readonly Placed[] = [
  { model: 'hut2', ...AWA_HUT, yaw: -0.75, height: 4 },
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
  { model: 'fir', x: 9.2, z: 22, yaw: 0.2, height: 10 },
  { model: 'fir', x: 7.8, z: 16, yaw: 3.2, height: 6.9 },
  { model: 'fir', x: 6, z: 20.5, yaw: 1.3, height: 8 },
  { model: 'fir', x: 3.6, z: 21.5, yaw: 5, height: 5.2 },
  { model: 'fir', x: 0.7, z: 21.4, yaw: 2.6, height: 4.8 },
  { model: 'fir', x: -1.1, z: 23, yaw: 0.9, height: 5 },
  { model: 'fir', x: 13, z: 17, yaw: 4.4, height: 8 },
  { model: 'boulder', x: 13.6, z: 1.6, yaw: 0.8, height: 1.3 },
  { model: 'boulder', x: -11.5, z: 6.5, yaw: 2.8, height: 1 },
  { model: 'hearth', x: -1.4, z: -1.8, yaw: 0.3, height: 0.35 },
];

/** La hauteur que la neige avait là : la hutte ne bouge pas. */
const HUT_FLOOR = snowfield(AWA_HUT.x, AWA_HUT.z);

export const MOUNTAIN_CAMP: CinematicSet = {
  name: 'mountain-camp',
  label: 'Le camp de la montagne',
  island: {
    size: 320,
    resolution: 441,
    // Le plan 3 se joue autour de Tor, à ras de neige.
    focus: { x: 1.5, z: 9, fine: 0.075 },
    height,
    paint,
    matter: (x, z) => ({ snow: 1 - indoorsShare(x, z), stone: 0.75 * indoorsShare(x, z), haze: 0 }),
    props: dressed([
      ...HUTS,
      ...AT_HOME,
      ...FOREGROUND,
      ...scatter(11, 46, 'fir', { x: [-46, 46], z: [-70, 0] }, [5, 10], (x, z) => flank(x, z) > 1.5 && flank(x, z) < 26 && offRock(x, z, WALLS)),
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
  room: ROOM,
  scenery: {
    // L’herbe morte dépasse où la neige est mince.
    tufts: growTufts(14, 1500, { x: [-12, 12], z: [-8, 14] }, [0.07, 0.17], [[0.5, 0.42, 0.28], [0.68, 0.6, 0.44]], (x, z) => {
      const trodden = Math.abs(onTrack(x, z, TRACK).aside);
      if (trodden < 0.8 || Math.hypot(x - 0.35, z - 11) < 0.9 || HUTS.some((hut) => Math.hypot(x - hut.x, z - hut.z) < hut.height * 0.8)) return 0;
      return smoothstep(0.55, 0.68, roughNoise(x * 0.7 + 5, z * 0.7));
    }),
    smokes: [{ ...AWA_HUT, lift: 4, blown: true }],
    // Le dernier feu du camp. Au plan 3, Awa en emporte la braise : il ne reste qu’une lueur, au ras du foyer.
    doorways: [{ x: 3.95, z: 6.95, lift: 0.9, width: 1.5, shot: 'intro-01' }, { ...AWA_HEARTH, lift: 0.14, width: 0.28, shot: 'intro-03' }],
    fires: [{ ...AWA_HEARTH, size: 0.18 }],
    // Du gravier sur la terre battue, hors du foyer.
    pebbles: growTufts(15, 420, { x: [ROOM.x - 2.8, ROOM.x + 2.8], z: [ROOM.z - 2.8, ROOM.z + 2.8] }, [0.02, 0.06], [[0.34, 0.31, 0.28], [0.62, 0.58, 0.52]], (x, z) => (indoorsShare(x, z) > 0.95 && Math.hypot(x - AWA_HEARTH.x, z - AWA_HEARTH.z) > 0.4 ? 1 : 0)),
    prints: true,
    forest: scatter(13, 150, 'fir', { x: [-85, 85], z: [-125, -20] }, [6, 11], (x, z) => flank(x, z) > (z < -55 ? 3 : 12) && roughNoise(x * 0.05, z * 0.05) > 0.45 && offRock(x, z, WALLS)),
  },
};
