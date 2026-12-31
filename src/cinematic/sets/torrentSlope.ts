import { blend, cliffs, dressed, growTufts, mix, noise, offRock, rooted, roughNoise, scatter, seeded, smoothstep, type CinematicSet, type Matter, type Placed, type Rgb, type Stream } from './kit';

const GRASS: Rgb = [0.36, 0.42, 0.22];
const OLD_GRASS: Rgb = [0.5, 0.46, 0.28];
const SOAKED: Rgb = [0.2, 0.2, 0.13];
const SNOW: Rgb = [0.92, 0.94, 0.96];
const ROCK: Rgb = [0.46, 0.45, 0.43];
const GRAVEL: Rgb = [0.5, 0.47, 0.42];
const TRAIL: Rgb = [0.74, 0.65, 0.51];

const WALLS = [
  [50, -34, -0.6, 17],
  [64, -20, -0.8, 21],
  [40, -46, -0.3, 15],
] as const;

type Knot = readonly [x: number, value: number];

/** Une courbe souple qui passe par des points rangés selon x, et file droit au-delà. */
function curve(knots: readonly Knot[]): (x: number) => number {
  const slope = (index: number): number => {
    const [before, after] = [knots[Math.max(0, index - 1)]!, knots[Math.min(knots.length - 1, index + 1)]!];
    return (after[1] - before[1]) / (after[0] - before[0]);
  };
  return (x) => {
    const last = knots.length - 1;
    if (x <= knots[0]![0]) return knots[0]![1] + slope(0) * (x - knots[0]![0]);
    if (x >= knots[last]![0]) return knots[last]![1] + slope(last) * (x - knots[last]![0]);
    const index = knots.findIndex(([at]) => at > x) - 1;
    const [[x0, y0], [x1, y1]] = [knots[index]!, knots[index + 1]!];
    const span = x1 - x0;
    const u = (x - x0) / span;
    const [u2, u3] = [u * u, u * u * u];
    return (2 * u3 - 3 * u2 + 1) * y0 + (u3 - 2 * u2 + u) * span * slope(index) + (3 * u2 - 2 * u3) * y1 + (u3 - u2) * span * slope(index + 1);
  };
}

/** L’axe du torrent, vu de dessus. Il descend vers les x négatifs ; en amont, il tourne derrière l’épaule de la montagne. */
export const torrentAxis = curve([[-60, 7], [-35, 3], [-20, 0.6], [-10, 1], [-3, 2.3], [0.5, 2.9], [5, 3], [9, 2.2], [13, 0.2], [17, -1.2], [24, -5], [40, -14], [70, -25], [100, -35]]);

/** Le sentier serpente en S sur la rive de la caméra, puis passe à gué. */
export const trailAxis = curve([[-40, 9], [-20, 7], [-10, 7.6], [-5, 7.8], [-2, 7.5], [0.2, 7.6], [2.4, 7.8], [6, 8.5], [10.5, 7], [15, 3.9], [20, 3.7], [26, -1.2], [34, -4], [60, -14]]);

/** Le sol de la rive du sentier : la pente, avec un replat au passage du ruisseau. */
const bankLevel = curve([[-60, -19], [-35, -9.5], [-21, -4.4], [-12, -2.6], [-6, -1], [-2, 0.42], [2.4, 0.56], [6, 1.35], [10, 2.9], [15, 4.1], [20, 5.9], [30, 9.3], [41, 13], [100, 37]]);

/** Les chutes, de l’aval vers l’amont : la lèvre, la hauteur de l’eau en bas, puis en haut. */
export const FALLS = [
  { lip: -34, foot: -12, top: -8.8 },
  { lip: -20, foot: -7, top: -4.6 },
  { lip: -9.4, foot: -3.8, top: -2 },
  { lip: 0.9, foot: -1.7, top: -0.05 },
  { lip: 9.4, foot: 0.4, top: 2.4 },
  { lip: 17.4, foot: 2.9, top: 5.1 },
  { lip: 29, foot: 6.2, top: 8.6 },
  { lip: 41, foot: 9.4, top: 12 },
  { lip: 100, foot: 34, top: 36 },
] as const;
const FALL_LENGTH = 1.1;

/** La surface de l’eau descend par paliers : un bassin presque plat, puis une chute. */
export function torrentLevel(x: number): number {
  const next = FALLS.findIndex(({ lip }) => lip > x);
  if (next === 0) return FALLS[0].foot + 0.1 * (x - FALLS[0].lip);
  const above = FALLS[next] ?? FALLS.at(-1)!;
  const below = FALLS[next === -1 ? FALLS.length - 1 : next - 1]!;
  if (next === -1) return below.top;
  const start = above.lip - FALL_LENGTH;
  if (x > start) return mix(above.foot, above.top, smoothstep(0, 1, (x - start) / FALL_LENGTH));
  return mix(below.top, above.foot, (x - below.lip) / (start - below.lip));
}

/** Le torrent se serre entre les blocs à chaque chute, puis s’étale. */
function halfWidth(x: number): number {
  const nearest = Math.min(...FALLS.map(({ lip }) => Math.abs(x - lip + FALL_LENGTH / 2)));
  return mix(1.5, 2.5, smoothstep(0.6, 2.6, nearest)) + 0.3 * (noise(x * 0.8, 3) - 0.5);
}

/** La distance à une courbe qui suit x, mesurée en travers et signée : positive du côté de la caméra. */
function across(axis: (x: number) => number, x: number, z: number): number {
  const slope = axis(x + 0.25) - axis(x - 0.25);
  return (z - axis(x)) / Math.hypot(1, slope * 2);
}

/** D’où l’on regarde : les crêtes du fond se rangent autour de l’œil. */
const EYE = { x: -4.3, z: 11.75 };

/** Les crêtes du fond, de la plus proche à la plus lointaine : leur distance, et leur hauteur selon la direction, en degrés depuis −z. */
const RIDGES: readonly { away: number; top: (degrees: number) => number }[] = [
  { away: 115, top: curve([[-40, 14], [-10, 14], [4, 9], [16, -4], [30, -22], [60, -26]]) },
  { away: 175, top: curve([[-40, 0], [0, -14], [14, -10], [27, 6], [40, 22], [60, 34]]) },
  { away: 255, top: curve([[-40, 30], [0, 30], [12, 24], [22, 12], [31, 15], [45, 26], [60, 30]]) },
  { away: 360, top: curve([[-40, 26], [0, 34], [12, 30], [20, 34], [28, 27], [40, 36], [60, 30]]) },
];
const VALLEY_FLOOR = -30;

/** La grande vallée : des croupes douces qui se croisent, de plus en plus loin. */
function valley(x: number, z: number): number {
  const away = Math.hypot(x - EYE.x, z - EYE.z);
  const degrees = (Math.atan2(x - EYE.x, EYE.z - z) * 180) / Math.PI;
  const wander = 5 * (roughNoise(x * 0.02 + 3, z * 0.02) - 0.5);
  const hills = RIDGES.map(({ away: at, top }) => (top(degrees) + wander - VALLEY_FLOOR) * Math.exp(-(((away - at) / (at * 0.31)) ** 2)));
  return VALLEY_FLOOR + Math.max(...hills, 0) + 3 * (roughNoise(x * 0.06, z * 0.06) - 0.5);
}

/** En amont, l’épaule de la montagne tient l’autre rive ; vers l’aval, le sol tombe dans la vallée. */
function farBank(x: number, z: number, aside: number): number {
  const shoulder = bankLevel(x) * mix(1, 0.6, smoothstep(15, 70, aside)) + 0.3 + 0.26 * Math.max(0, aside - 5) + 9 * smoothstep(10, 60, aside) * roughNoise(x * 0.05, z * 0.05);
  const bearing = Math.atan2(x - EYE.x, EYE.z - z);
  const open = smoothstep(8, 34, aside) * (1 - smoothstep(0.62, 1.02, bearing));
  return mix(shoulder, valley(x, z), Math.max(open, smoothstep(110, 190, aside)));
}

function nearBank(x: number, side: number): number {
  return bankLevel(x) + 0.1 * Math.max(0, side - 6);
}

/** Un ruisseau de fonte descend de la neige, coupe le sentier et rejoint le torrent au-dessus de la chute. */
const BROOK: Stream = (() => {
  const along = [[12, 16.5, 0.45], [9.4, 14.6, 0.5], [6.2, 12.4, 0.6], [3.4, 10.9, 0.8], [1.5, 9.4, 1.2], [0.3, 7.7, 1.6], [1.5, 5.9, 1.2], [2.8, 4.6, 0.9], [3.6, 3.8, 0.7]] as const;
  const [alongX, alongZ, alongHalf] = [0, 1, 2].map((axis) => curve(along.map((point, index) => [index, point[axis]!]))) as [ReturnType<typeof curve>, ReturnType<typeof curve>, ReturnType<typeof curve>];
  const points: Stream[number][] = [];
  let level = Number.POSITIVE_INFINITY;
  for (let at = 0; at <= along.length - 1; at += 1 / 12) {
    const [x, z] = [alongX(at), alongZ(at)];
    const side = across(torrentAxis, x, z);
    // L’eau reste sous l’herbe, puis passe sous celle du torrent : on ne voit pas où le ruban s’arrête.
    level = Math.min(level, mix(torrentLevel(x) - 0.12, nearBank(x, side) - 0.36, smoothstep(1.8, 3.8, side)));
    points.push({ x, y: level, z, halfWidth: alongHalf(at) });
  }
  return points;
})();

/** Le point du ruisseau le plus proche. */
function atBrook(x: number, z: number): { away: number; y: number; half: number } {
  let best = { away: Number.POSITIVE_INFINITY, y: 0, half: 1 };
  if (x < -5 || x > 16 || z < 1) return best;
  for (const point of BROOK) {
    const away = Math.hypot(x - point.x, z - point.z);
    if (away < best.away) best = { away, y: point.y, half: point.halfWidth };
  }
  return best;
}

/** Trois pierres plates pour passer le ruisseau, et une quatrième sur la rive : le dessus de chacune est à `STONE_TOP`. */
export const STONES: readonly { x: number; z: number }[] = [1.15, 0.2, -0.75].map((x) => ({ x, z: trailAxis(x) }));
export const LANDING = { x: -1.65, z: trailAxis(-1.65) + 0.42 };
const STONE_TOP = 0.44;

/** Les grandes plaques de neige du croquis, près de la caméra : leur centre et leurs rayons. */
const DRIFTS = [
  [1.2, 11.9, 3.1, 1.5],
  [9.6, 11.4, 3.8, 1.9],
  [2.6, -3.4, 5.2, 2.7],
  [-6.5, -2.4, 4.6, 2.8],
  [10.6, -4.6, 4.4, 2.7],
  [18, -8.2, 5.5, 3],
  [15, 9.8, 4.5, 2.2],
  [21, 8, 4, 2],
  [-7.5, 11.4, 3, 1.6],
] as const;

/** L’épaisseur de neige, de 0 à 1 : un bord net et rond, un dessus plat. */
function drift(x: number, z: number): number {
  const lobes = 0.55 * (roughNoise(x * 0.55 + 2, z * 0.55) - 0.5);
  const near = Math.max(...DRIFTS.map(([atX, atZ, wide, deep]) => 1 - Math.hypot((x - atX) / wide, (z - atZ) / deep)));
  const far = 3.4 * (roughNoise(x * 0.075 + 4, z * 0.075) - 0.5) * smoothstep(13, 24, Math.hypot(x - 4, z - 4));
  const thawed = Math.max(
    1 - smoothstep(halfWidth(x) + 0.3, halfWidth(x) + 1, Math.abs(across(torrentAxis, x, z))),
    1 - smoothstep(0.75, 1.5, Math.abs(across(trailAxis, x, z))),
    (() => { const { away, half } = atBrook(x, z); return 1 - smoothstep(half + 0.1, half + 0.8, away); })()
  );
  return Math.max(near, far) + lobes - 2 * thawed;
}
const snowAt = (x: number, z: number): number => smoothstep(0, 0.09, drift(x, z));
const snowDepth = (x: number, z: number): number => 0.5 * Math.sqrt(smoothstep(0, 0.3, drift(x, z)));

function height(x: number, z: number): number {
  const side = across(torrentAxis, x, z);
  const aside = Math.abs(side);
  const half = halfWidth(x);
  const onSand = 1 - smoothstep(0.35, 0.95, Math.abs(across(trailAxis, x, z)));
  const rough = (roughNoise(x * 0.22, z * 0.22) - 0.5) * 1.1 * smoothstep(9, 15, aside) + 0.24 * (roughNoise(x * 0.8, z * 0.8) - 0.5) * (1 - onSand);
  const bank = (side > 0 ? nearBank(x, side) - 0.13 * onSand : farBank(x, z, aside)) + rough + snowDepth(x, z);
  // Le lit suit l’eau d’en bas : au bord d’une chute, il ne perce pas le rideau.
  const bed = torrentLevel(x - 1.4) - 0.9;
  const shore = mix(bed, bank, smoothstep(half * 0.85, half + (side > 0 ? mix(1.6, 0.55, smoothstep(-3, 1.5, x)) : 0.55), aside));
  const { away, y, half: narrow } = atBrook(x, z);
  return mix(Math.min(shore, y - 0.3), shore, smoothstep(narrow * 0.75, narrow + 0.35, away));
}

/** Sur le gué, on marche sur le dessus des pierres. */
function footing(x: number, z: number): number {
  const { away, half } = atBrook(x, z);
  if (Math.abs(z - trailAxis(x)) > 1) return height(x, z);
  // Passé la dernière pierre, le pied redescend vers le sol sans marche.
  return Math.max(height(x, z), STONE_TOP - 1.2 * Math.max(0, away - half - 0.3));
}

/** Combien d’air sépare un point de l’œil : chaque croupe est plus pâle que la précédente, et la dernière se perd dans le ciel. */
function haze(x: number, z: number): number {
  return 0.97 * (1 - Math.exp(-Math.max(0, Math.hypot(x - EYE.x, z - EYE.z) - 32) / 125));
}

const onTrail = (x: number, z: number): number => 1 - smoothstep(0.45, 0.85, Math.abs(across(trailAxis, x, z)) + (roughNoise(x, z) - 0.5) * 0.4);

function wetAt(x: number, z: number): number {
  const ragged = roughNoise(x * 0.8, z * 0.8) - 0.5;
  const { away, half } = atBrook(x, z);
  const beside = Math.min(Math.abs(across(torrentAxis, x, z)) - halfWidth(x), away - half);
  return 1 - smoothstep(0, 0.6, beside + ragged);
}

/** La roche perce où la pente est raide. Au loin, elle ne garde que les arêtes : la neige tient le reste. */
function rockAt(x: number, z: number, steep: number): number {
  const far = smoothstep(40, 90, Math.hypot(x, z));
  const ragged = far * 0.5 * (roughNoise(x * 0.06, z * 0.06 + 9) - 0.5);
  return smoothstep(0.24 + 0.16 * far, 0.38 + 0.24 * far, steep + ragged) * (1 - snowAt(x, z));
}

function paint(x: number, z: number, steep: number): Rgb {
  const grass = blend(GRASS, OLD_GRASS, roughNoise(x * 0.35, z * 0.35));
  // La neige qui fond détrempe l’herbe à son bord : c’est ce trait sombre qui la découpe.
  const thaw = smoothstep(-0.28, -0.02, drift(x, z)) * (1 - smoothstep(30, 60, Math.hypot(x, z)));
  const turf = blend(blend(grass, SOAKED, 0.75 * thaw), ROCK, rockAt(x, z, steep));
  const ground = blend(blend(turf, TRAIL, onTrail(x, z)), blend(GRAVEL, ROCK, roughNoise(x * 2.4, z * 2.4)), wetAt(x, z));
  return blend(ground, SNOW, snowAt(x, z));
}

function matter(x: number, z: number, steep: number): Matter {
  return {
    snow: snowAt(x, z),
    stone: Math.max(0.12, 0.65 * onTrail(x, z), wetAt(x, z), 0.4 * rockAt(x, z, steep)),
    haze: haze(x, z),
  };
}

const STREAM: Stream = Array.from({ length: 1301 }, (_, index) => {
  const x = 100 - index * 0.12;
  return { x, y: torrentLevel(x), z: torrentAxis(x), halfWidth: halfWidth(x) };
});

/** Là où une pierre trouve son appui : le sol, ou l’eau, qui cache son pied. */
function seat(x: number, z: number): number {
  return Math.abs(across(torrentAxis, x, z)) < halfWidth(x) ? Math.max(height(x, z), torrentLevel(x) - 0.25) : height(x, z);
}

/** L’appui le plus bas sous une pierre, et de quel côté il se trouve. */
export function lowestSeat(x: number, z: number, tall: number): { x: number; z: number; y: number } {
  const around = Array.from({ length: 12 }, (_, index) => {
    const [atX, atZ] = [x + 0.45 * tall * Math.cos((index * Math.PI) / 6), z + 0.45 * tall * Math.sin((index * Math.PI) / 6)];
    return { x: atX, z: atZ, y: seat(atX, atZ) };
  });
  return around.reduce((low, point) => (point.y < low.y ? point : low));
}

/** Aucune pierre ne flotte : elle s’enfonce s’il manque peu, sinon d’autres pierres s’empilent sous elle jusqu’au sol. */
function settled(rock: Placed): Placed[] {
  const { x, z, height: tall, yaw } = rock;
  const base = height(x, z) + (rock.lift ?? 0);
  const low = lowestSeat(x, z, tall);
  const gap = base - low.y;
  if (gap <= 0) return [rock];
  if (gap < 0.3 * tall) return [{ ...rock, lift: (rock.lift ?? 0) - gap - 0.03 }];
  const under = { x: mix(x, low.x, 0.5), z: mix(z, low.z, 0.5), height: Math.max(0.6, tall * 0.95) };
  return [rock, ...settled({ ...under, model: 'boulder', yaw: yaw + 2.1, lift: base + 0.5 * tall - under.height - height(under.x, under.z) })];
}

/** De gros blocs serrent l’eau à chaque chute, et un autre la fend, juste avant la lèvre. */
const FALL_ROCKS: readonly Placed[] = FALLS.filter(({ lip }) => lip > -12 && lip < 45).flatMap(({ lip, top }, step): Placed[] => {
  const [z, half] = [torrentAxis(lip), halfWidth(lip - 0.4)];
  /** Un bloc planté dans l’eau : `up` est la hauteur de son sommet au-dessus de la lèvre. */
  const planted = (model: Placed['model'], x: number, side: number, tall: number, up: number, yaw: number): Placed => {
    const at = { x: lip + x, z: z + side };
    return { model, ...at, yaw, height: tall, lift: top + up - tall - height(at.x, at.z) };
  };
  return [
    planted('boulder', -0.2, -half - 1.1, 2.4, 0.7, 1.35 + step * 1.3),
    planted('boulder', 0.2, half + 1.1, 1.9, lip < 2 ? 0.1 : 0.5, 1.8 - step * 1.35),
    planted('boulder', 0.9, -half - 0.5, 1.6, 0.6, step * 1.7),
    planted('boulder', 1.2, half + 0.6, 1.3, 0.25, step * 1.1 + 2),
    planted('boulder', -1.9, -half - 0.6, 1.7, -0.5, step * 2.3 + 1),
    planted('boulder', 1.7, half * 0.35, 1.2, 0.2, step * 1.9),
    planted('boulder', -1.7, -half * 0.6, 0.7, -1.3, step * 2.7),
  ];
});

/** Des blocs et des pierres plates tiennent les deux rives, serrés les uns contre les autres. */
const BANK_ROCKS: readonly Placed[] = (() => {
  const random = seeded(31);
  const rocks: Placed[] = [];
  for (const side of [-1, 1]) {
    for (let x = -11; x < 27; x += mix(0.75, 1.5, random())) {
      const [tall, turn, kind, sink] = [mix(0.55, 1.35, random()), mix(-0.5, 0.5, random()), random(), mix(0.35, 0.55, random())];
      const z = torrentAxis(x) + side * (halfWidth(x) + 0.32);
      const { away, half } = atBrook(x, z);
      if (away < half + 0.5) continue;
      // Près des acteurs, les rochers restent bas.
      const low = side > 0 && x > -5 && x < 8 ? 0.7 : 1;
      const size = tall * low * (kind < 0.75 ? 1 : 0.5);
      rocks.push({ model: kind < 0.75 ? 'boulder' : 'bankRock', x, z, yaw: turn * 12, height: size, lift: -size * sink });
    }
  }
  return rocks;
})();

const FORD: readonly Placed[] = [...STONES, LANDING].map(({ x, z }, index) => {
  const ashore = index === 3;
  const tall = ashore ? 0.42 : 0.72;
  return { model: ashore ? 'bankRock' : 'boulder', x, z, yaw: [0.3, 2.2, 4.4, 1.2][index]!, height: tall, lift: STONE_TOP + 0.03 - tall - height(x, z) };
});

const clear = (x: number, z: number, far: number): boolean => Math.abs(across(torrentAxis, x, z)) > far;

export const TORRENT_SLOPE: CinematicSet = {
  name: 'torrent-slope',
  label: 'La pente du torrent',
  // Loin des autres îlots : celui-ci porte toute une vallée.
  footing,
  island: {
    size: 1000,
    resolution: 601,
    focus: { x: 3, z: 6, fine: 0.06 },
    height,
    paint,
    matter,
    props: dressed([
      ...FORD,
      ...[
        ...FALL_ROCKS,
        ...BANK_ROCKS,
        // La langue de terre entre le ruisseau et la chute est tenue par des pierres.
        { model: 'boulder', x: -1.1, z: 5.9, yaw: 0.7, height: 0.8, lift: -0.4 },
        { model: 'bankRock', x: -0.5, z: 5.3, yaw: 2.2, height: 0.42, lift: -0.15 },
        { model: 'boulder', x: -1.9, z: 6.1, yaw: 3.9, height: 0.6, lift: -0.3 },
        ...scatter(23, 9, 'boulder', { x: [-14, 40], z: [-20, 20] }, [0.7, 1.5], (x, z) => clear(x, z, 6) && Math.abs(across(trailAxis, x, z)) > 2.5 && atBrook(x, z).away > 2.5 && Math.hypot(x - EYE.x, z - EYE.z) > 6),
      ].flatMap((rock) => settled(rock as Placed)),
      // Des pierres le long du ruisseau et du sentier.
      ...scatter(27, 16, 'bankRock', { x: [-2, 9], z: [5, 14] }, [0.12, 0.3], (x, z) => {
        const { away, half } = atBrook(x, z);
        return away > half + 0.05 && away < half + 0.5 && Math.abs(across(trailAxis, x, z)) > 0.9;
      }),
      ...scatter(26, 36, 'bankRock', { x: [-12, 30], z: [-6, 12] }, [0.1, 0.24], (x, z) => {
        const beside = Math.abs(across(trailAxis, x, z));
        return beside > 0.95 && beside < 1.5 && clear(x, z, 3) && atBrook(x, z).away > 2;
      }),
      // Les sapins du croquis : un à droite du sentier, les autres derrière l’eau.
      { model: 'fir', x: 9.2, z: 10, yaw: 1.2, height: 3.9 },
      { model: 'fir', x: 0.8, z: -7.4, yaw: 0.4, height: 4.6 },
      { model: 'fir', x: -2.2, z: -8.6, yaw: 2.1, height: 3.8 },
      { model: 'fir', x: 4.4, z: -10.4, yaw: 5, height: 3.6 },
      { model: 'fir', x: 11.6, z: -9.4, yaw: 3.3, height: 4.2 },
      { model: 'fir', x: 13.6, z: -10.6, yaw: 1.7, height: 3.4 },
      ...scatter(22, 16, 'fir', { x: [16, 62], z: [-44, -12] }, [4, 7], (x, z) => clear(x, z, 8) && offRock(x, z, WALLS)),
      ...cliffs(WALLS).map((wall) => rooted(wall, height)),
    ]),
  },
  scenery: {
    streams: [STREAM, BROOK],
    sprays: FALLS.filter(({ lip }) => lip > -12 && lip < 30).flatMap(({ lip }) => {
      const x = lip - FALL_LENGTH - 0.2;
      return [-0.8, 0.8].map((side) => ({ x, y: torrentLevel(x) + 0.1, z: torrentAxis(x) + side }));
    }),
    tufts: growTufts(24, 11000, { x: [-14, 34], z: [-14, 20] }, [0.12, 0.34], [[0.36, 0.42, 0.2], [0.56, 0.5, 0.3]], (x, z) => {
      const beside = Math.abs(across(trailAxis, x, z));
      if (wetAt(x, z) > 0.4 || beside < 0.8 || snowAt(x, z) > 0.1) return 0;
      // L’herbe est plus drue au bord du sentier : c’est elle qui le dessine.
      return Math.max(smoothstep(0.3, 0.6, roughNoise(x * 0.4 + 2, z * 0.4)), 0.9 * (1 - smoothstep(1.1, 1.7, beside)));
    }),
    forest: scatter(25, 900, 'fir', { x: [-170, 190], z: [-330, -30] }, [6, 11], (x, z) => {
      return roughNoise(x * 0.024, z * 0.024) > 0.47 && clear(x, z, 26) && offRock(x, z, WALLS);
    }).map((tree) => ({ ...tree, pale: haze(tree.x, tree.z) })),
  },
};
