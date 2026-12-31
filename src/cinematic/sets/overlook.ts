import { across, blend, cliffs, curve, dressed, growTufts, mix, noise, rooted, roughNoise, scatter, smoothstep, type CinematicSet, type Crowded, type Matter, type Placed, type Rgb, type Stream } from './kit';

const MEADOW: Rgb = [0.6, 0.66, 0.4];
const MEADOW_DEEP: Rgb = [0.44, 0.53, 0.29];
const UNDERWOOD: Rgb = [0.27, 0.34, 0.18];
const ROCK: Rgb = [0.5, 0.48, 0.45];
const GRAVEL: Rgb = [0.66, 0.62, 0.55];
const STRAW: readonly [Rgb, Rgb] = [[0.72, 0.66, 0.42], [0.42, 0.48, 0.24]];

/** La crête d’où l’on découvre la plaine : sa hauteur, et la longueur de la pente qui descend. */
export const CREST = 18;
const SLOPE = 27;
/** Le bord de la crête, face à la plaine, qui s’étend vers les z négatifs. */
const crestEdge = (x: number): number => -1.9 - 0.1 * Math.max(-20, Math.min(20, x)) + 1.5 * (noise(x * 0.45, 4) - 0.5) + 0.5 * (noise(x * 1.7, 9) - 0.5);

/** L’axe de la rivière : elle tombe des rochers, à droite au fond, traverse la plaine et sort à gauche. */
export const riverAxis = curve([[-400, -14], [-220, -22], [-110, -35], [-62, -46], [-34, -58], [-14, -72], [6, -84], [26, -92], [42, -104], [60, -122], [90, -150], [140, -190], [400, -390]]);
const riverSide = (x: number, z: number): number => across(riverAxis, x, z);

/** La source tombe en deux marches. */
const STEPS = [{ lip: 41, rise: 4 }, { lip: 48, rise: 5 }] as const;
const FALL_LENGTH = 1.6;
export function riverLevel(x: number): number {
  const falls = STEPS.reduce((sum, { lip, rise }) => sum + rise * smoothstep(lip, lip + FALL_LENGTH, x), 0);
  return 0.006 * Math.max(-150, Math.min(150, x)) + falls;
}
function halfWidth(x: number): number {
  return mix(5.2, 2.8, smoothstep(28, 42, x)) + 1.4 * (noise(x * 0.07, 2) - 0.5);
}

/** Le plateau rocheux d’où tombe la source : positif dessus, en mètres depuis son bord. */
function plateau(x: number, z: number): number {
  return (x - 42) * 0.6 - (z + 104) * 0.8 + 9 * (roughNoise(x * 0.06, z * 0.06) - 0.5);
}

/** La plaine, douce et ouverte, puis le plateau et les collines du fond. */
function plain(x: number, z: number): number {
  const side = riverSide(x, z);
  const roll = 1.3 + 1.8 * (roughNoise(x * 0.03, z * 0.03) - 0.4) * smoothstep(5, 25, Math.abs(side));
  const behind = 0.035 * Math.max(0, -side - 20);
  const bluff = 9 * smoothstep(0, 7, plateau(x, z));
  const hill = 44 * Math.exp(-((x + 75) ** 2 / 9000 + (z + 310) ** 2 / 3800)) + 26 * Math.exp(-((x - 170) ** 2 / 9000 + (z + 350) ** 2 / 3000));
  return roll + behind + bluff + hill;
}

function height(x: number, z: number): number {
  const half = halfWidth(x);
  const aside = Math.abs(riverSide(x, z));
  const shore = mix(riverLevel(x - 1.6) - 1, plain(x, z), smoothstep(half * 0.8, half + 2.6, aside));
  const down = crestEdge(x) - z;
  const crest = CREST + 0.16 * (roughNoise(x * 0.5, z * 0.5) - 0.5) + 0.03 * Math.max(0, z);
  if (down <= 0) return crest;
  // Le bord casse net, puis la pente s’adoucit jusqu’à la plaine.
  const brink = 0.9 * smoothstep(0, 0.8, down) + 1.2 * (roughNoise(x * 0.18, z * 0.18) - 0.5) * smoothstep(1, 6, down);
  return mix(crest - brink, shore, smoothstep(0, 1, down / SLOPE));
}

/** Combien d’air sépare un point de la crête : le fond pâlit. */
const haze = (x: number, z: number): number => 0.85 * (1 - Math.exp(-Math.max(0, Math.hypot(x, z) - 70) / 230));

/** La forêt tient toute l’autre rive ; la plaine, de ce côté, reste ouverte. */
function wooded(x: number, z: number): boolean {
  const side = riverSide(x, z);
  const grove = roughNoise(x * 0.035 + 5, z * 0.035);
  if (plateau(x, z) > 9) return grove > 0.4 && Math.abs(side) > 9;
  return side < -13 - 9 * noise(x * 0.09, 6) && grove > 0.33;
}

function paint(x: number, z: number, steep: number): Rgb {
  const meadow = blend(MEADOW, MEADOW_DEEP, smoothstep(0.35, 0.65, roughNoise(x * 0.06, z * 0.06)));
  const turf = blend(meadow, UNDERWOOD, wooded(x, z) ? 0.9 : 0);
  const shingle = 1 - smoothstep(0.4, 2.4, Math.abs(riverSide(x, z)) - halfWidth(x) + 2.4 * (roughNoise(x * 0.3, z * 0.3) - 0.5));
  return blend(blend(turf, GRAVEL, shingle), ROCK, smoothstep(0.24, 0.42, steep));
}

function matter(x: number, z: number, steep: number): Matter {
  const bare = 1 - smoothstep(0.1, 1.2, Math.abs(crestEdge(x) - z));
  return { snow: 0, stone: Math.max(0.14, 0.4 * bare, 0.5 * smoothstep(0.24, 0.42, steep)), haze: haze(x, z) };
}

const STREAM: Stream = Array.from({ length: 1101 }, (_, index) => {
  const x = 150 - index * 0.4;
  return { x, y: riverLevel(x), z: riverAxis(x), halfWidth: halfWidth(x) + 0.7 };
});

/** Les gros blocs qui serrent la chute, et ceux qui percent au bord du plateau. */
const FALL_ROCKS: Placed[] = [
  ...scatter(71, 46, 'boulder', { x: [12, 82], z: [-150, -78] }, [3, 6.5], (x, z) => Math.abs(plateau(x, z) - 3) < 4 && Math.abs(riverSide(x, z)) > halfWidth(x) + 0.8),
  ...scatter(72, 16, 'boulder', { x: [37, 56], z: [-122, -94] }, [2, 3.6], (x, z) => Math.abs(Math.abs(riverSide(x, z)) - halfWidth(x) - 0.6) < 1.2),
].map((rock) => ({ ...rock, lift: -rock.height * 0.3 }));

/** Le gué : des pierres en travers de l’eau, et des galets sur les deux rives. */
const FORD_ROCKS: Placed[] = [
  ...scatter(73, 26, 'boulder', { x: [-40, -27], z: [-68, -48] }, [0.7, 1.6], (x, z) => Math.abs(riverSide(x, z)) < 8),
  ...scatter(74, 34, 'boulder', { x: [-75, 36], z: [-105, -38] }, [0.8, 2.1], (x, z) => Math.abs(Math.abs(riverSide(x, z)) - halfWidth(x) - 0.8) < 0.8),
].map((rock) => ({ ...rock, lift: Math.max(-rock.height * 0.3, riverLevel(rock.x) - 0.35 * rock.height - height(rock.x, rock.z)) }));

/** La paroi du plateau, de part et d’autre de la chute. */
const WALLS = cliffs(
  ([[-48, 8], [-36, 9.5], [-25, 10], [-14, 9], [13, 10.5], [25, 9.5], [37, 9]] as const).map(([along, tall]) => [42 + 0.8 * along + 1.2, -104 + 0.6 * along - 1.6, -0.64 + 0.3 * Math.sin(along), tall] as const)
).map((wall) => rooted({ ...wall, lift: -wall.height * 0.1 }, height));

const far = (tree: Placed): Crowded => ({ ...tree, pale: 0.1 * haze(tree.x, tree.z) });
/** Là où marchent Awa et Tor, et là où passe la caméra. */
const kept = (x: number, z: number): boolean => Math.abs(x) > 2.6 || z > 12;

export const OVERLOOK: CinematicSet = {
  name: 'overlook',
  label: 'La crête au-dessus de la Combe',
  island: {
    size: 900,
    resolution: 601,
    focus: { x: 0, z: -4, fine: 0.06 },
    height,
    paint,
    matter,
    props: dressed([
      // Le bord de la crête, comme sur le croquis : des rochers, des sapins des deux côtés, une souche à droite.
      { model: 'boulder', x: -3.3, z: -0.9, yaw: 0.6, height: 0.75, lift: -0.15 },
      { model: 'bankRock', x: -2.1, z: -1.5, yaw: 2.1, height: 0.3, lift: -0.05 },
      { model: 'boulder', x: 4.3, z: -1.8, yaw: 3.8, height: 0.95, lift: -0.2 },
      { model: 'bankRock', x: 3.1, z: -1.9, yaw: 0.4, height: 0.32, lift: -0.05 },
      { model: 'stump', x: 4.6, z: 0.9, yaw: 1.1, height: 0.6 },
      { model: 'fir', x: -5.2, z: -2.6, yaw: 0.4, height: 2.5 },
      { model: 'fir', x: -6.7, z: -1.2, yaw: 2.2, height: 3.1 },
      { model: 'fir', x: -4.3, z: -4.6, yaw: 4, height: 2.3 },
      { model: 'fir', x: 6.4, z: -3.2, yaw: 1.7, height: 3 },
      { model: 'fir', x: 8.1, z: -4.6, yaw: 5.1, height: 3.4 },
      { model: 'fir', x: 9.6, z: -2.7, yaw: 3.1, height: 3.8 },
      { model: 'bush', x: -7.8, z: -3.4, yaw: 1, height: 0.9 },
      ...WALLS,
      // Quelques arbres seuls dans la plaine : elle est ouverte, et leur ombre dit sa taille.
      { model: 'tree', x: 7, z: -73, yaw: 0.7, height: 7.5 },
      { model: 'tree', x: 40, z: -72, yaw: 2.4, height: 7 },
      ...scatter(75, 12, 'tree', { x: [44, 90], z: [-98, -38] }, [6, 8.5]),
      ...scatter(76, 6, 'bush', { x: [-50, 60], z: [-85, -34] }, [1, 1.8], (x, z) => riverSide(x, z) > 9),
    ]),
  },
  scenery: {
    streams: [STREAM],
    sprays: STEPS.map(({ lip }) => ({ x: lip - 0.8, y: riverLevel(lip - 0.5) + 0.2, z: riverAxis(lip - 0.8) })),
    tufts: [
      ...growTufts(77, 5200, { x: [-11, 11], z: [-6, 9] }, [0.1, 0.36], STRAW, (x, z) => {
        const trodden = smoothstep(0.5, 1.8, Math.abs(x)) * 0.8 + 0.2;
        return trodden * smoothstep(0.3, 0.6, roughNoise(x * 0.6, z * 0.6));
      }),
      ...growTufts(78, 26000, { x: [-60, 75], z: [-95, -9] }, [0.3, 0.85], STRAW, (x, z) => smoothstep(6, 9, riverSide(x, z)) * (0.12 + 0.88 * smoothstep(0.4, 0.6, roughNoise(x * 0.1, z * 0.1)))),
    ],
    ears: growTufts(79, 260, { x: [-9, 9], z: [-3, 5] }, [0.3, 0.55], STRAW, (x, z) => (kept(x, z) ? smoothstep(0.5, 0.65, noise(x * 0.8, z * 0.8)) : 0)),
    forest: [
      ...scatter(80, 620, 'tree', { x: [-190, 150], z: [-290, -40] }, [6.5, 10.5], wooded).map(far),
      ...scatter(81, 130, 'fir', { x: [-190, 150], z: [-290, -40] }, [7, 11.5], wooded).map(far),
      ...FALL_ROCKS,
      ...FORD_ROCKS,
    ],
  },
};
