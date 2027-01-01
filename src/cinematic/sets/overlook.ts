import type { Beast } from '../beasts';
import { remembered } from '../../mocup/blockout/remembered';
import { across, blend, cliffs, curve, dressed, growTufts, mix, noise, rooted, roughNoise, scatter, seeded, smoothstep, type CinematicSet, type Crowded, type Matter, type Placed, type Rgb, type Road, type Stream, type Tuft } from './kit';

const MEADOW: Rgb = [0.6, 0.66, 0.4];
const MEADOW_DEEP: Rgb = [0.44, 0.53, 0.29];
const UNDERWOOD: Rgb = [0.27, 0.34, 0.18];
const ROCK: Rgb = [0.5, 0.48, 0.45];
const GRAVEL: Rgb = [0.66, 0.62, 0.55];
const DUST: Rgb = [0.8, 0.71, 0.53];
const DRY_EARTH: Rgb = [0.7, 0.61, 0.44];
const RUT: Rgb = [0.5, 0.42, 0.29];
const PALE_GRAVEL: Rgb = [0.82, 0.78, 0.7];
const BANK: Rgb = [0.24, 0.19, 0.11];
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

/** Le chemin, tracé par l’auteur sur l’image : il descend de la crête, traverse la plaine, passe le gué et s’enfonce dans la forêt. */
const trailBy = (steps: number): readonly { x: number; z: number }[] => {
  const knots = [[1.8, -3], [5, -9], [8.5, -18], [9.5, -28], [8.5, -36], [4.5, -42.2], [-0.2, -45.6], [-9.5, -50.2], [-18.3, -56], [-26, -61.5], [-33.6, -67.3], [-43.8, -76.2], [-59, -92], [-75.9, -108.2], [-96, -124.5], [-128, -154], [-165, -190]] as const;
  const [alongX, alongZ] = [0, 1].map((axis) => curve(knots.map((knot, index) => [index, knot[axis]!]))) as [ReturnType<typeof curve>, ReturnType<typeof curve>];
  return Array.from({ length: (knots.length - 1) * steps + 1 }, (_, index) => ({ x: alongX(index / steps), z: alongZ(index / steps) }));
};
export const TRAIL = trailBy(12);
/** En mètres depuis le milieu : les deux ornières, le fossé qui sépare le chemin du champ, et le bord du ruban. */
const ROAD = { rut: 0.62, ditch: 1.45, edge: 3.2 };
/** Le sol passe sous le ruban du chemin, pour ne pas le percer. */
const ROAD_BED = 0.4;
/** À quelle distance du milieu du chemin, en mètres. Au-delà de vingt mètres, la valeur exacte ne sert à personne. */
export const fromTrail = remembered((x: number, z: number): number => {
  if (x > 30 || x < -185 || z > 17 || z < -210) return 20;
  let best = 20;
  for (let index = 1; index < TRAIL.length; index += 1) {
    const [a, b] = [TRAIL[index - 1]!, TRAIL[index]!];
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const share = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - a.x - share * dx, z - a.z - share * dz));
  }
  return best;
});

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

/** Le passage à gué, de 0 à 1 : là où le chemin est dans l’eau, ou presque. */
function inFord(x: number, z: number): number {
  return 1 - smoothstep(halfWidth(x) - 0.3, halfWidth(x) + 2.6, Math.abs(riverSide(x, z)));
}
/** Le remblai de cailloux du gué, un peu au-dessus de l’eau. */
const causeway = (x: number, z: number): number => riverLevel(x) + 0.22 + 0.2 * (roughNoise(x * 0.9, z * 0.9) - 0.5) - 1.3 * smoothstep(1.9, 3.3, fromTrail(x, z));

function land(x: number, z: number): number {
  const half = halfWidth(x);
  const aside = Math.abs(riverSide(x, z));
  // Le talus s’adoucit là où le chemin descend au gué.
  const shore = mix(riverLevel(x - 1.6) - 1, plain(x, z), smoothstep(half * 0.8, half + mix(14, 2.6, smoothstep(2, 8, fromTrail(x, z))), aside));
  // Le remblai rejoint la berge en pente douce, sans marche.
  const reach = fromTrail(x, z) < 3.5 ? 1 - smoothstep(half + 1.5, half + 9, aside) : 0;
  const low = shore + reach * Math.max(0, causeway(x, z) - shore);
  const down = crestEdge(x) - z;
  const crest = CREST + 0.16 * (roughNoise(x * 0.5, z * 0.5) - 0.5) + 0.03 * Math.max(0, z);
  if (down <= 0) return crest;
  // Le bord casse net, puis la pente s’adoucit jusqu’à la plaine.
  const brink = 0.9 * smoothstep(0, 0.8, down) + 1.2 * (roughNoise(x * 0.18, z * 0.18) - 0.5) * smoothstep(1, 6, down);
  return mix(crest - brink, low, smoothstep(0, 1, down / SLOPE));
}

function height(x: number, z: number): number {
  return land(x, z) - ROAD_BED * (1 - smoothstep(1.2, 1.8, fromTrail(x, z))) * smoothstep(3, 5, -z);
}

/** Combien d’air sépare un point de la crête : le fond pâlit. */
const haze = (x: number, z: number): number => 0.85 * (1 - Math.exp(-Math.max(0, Math.hypot(x, z) - 70) / 230));

/** La forêt tient toute l’autre rive ; la plaine, de ce côté, reste ouverte. */
function wooded(x: number, z: number): boolean {
  if (fromTrail(x, z) < 5) return false;
  const side = riverSide(x, z);
  const grove = roughNoise(x * 0.035 + 5, z * 0.035);
  if (plateau(x, z) > 9) return grove > 0.4 && Math.abs(side) > 9;
  return side < -13 - 9 * noise(x * 0.09, 6) && grove > 0.33;
}

/** L’ombre des sous-bois, de 0 à 1. Elle s’éteint en douceur : le sol est trop peu serré pour un bord net. */
function shade(x: number, z: number): number {
  const side = riverSide(x, z);
  const under = plateau(x, z) > 9 ? smoothstep(7, 15, Math.abs(side)) : smoothstep(11, 24, -side);
  return under * smoothstep(0.26, 0.46, roughNoise(x * 0.035 + 5, z * 0.035)) * smoothstep(3.5, 11, fromTrail(x, z));
}

function paint(x: number, z: number, steep: number): Rgb {
  const meadow = blend(MEADOW, MEADOW_DEEP, smoothstep(0.35, 0.65, roughNoise(x * 0.06, z * 0.06)));
  const turf = blend(meadow, UNDERWOOD, 0.85 * shade(x, z));
  const shingle = 1 - smoothstep(0.4, 2.4, Math.abs(riverSide(x, z)) - halfWidth(x) + 2.4 * (roughNoise(x * 0.3, z * 0.3) - 0.5));
  return blend(blend(turf, GRAVEL, shingle), ROCK, smoothstep(0.24, 0.42, steep));
}

function matter(x: number, z: number, steep: number): Matter {
  const bare = 1 - smoothstep(0.1, 1.2, Math.abs(crestEdge(x) - z));
  return { snow: 0, stone: Math.max(0.14, 0.4 * bare, 0.5 * smoothstep(0.24, 0.42, steep)), haze: haze(x, z) };
}

/** À quelle distance du milieu on se croit : le bord du chemin ondule un peu. */
const wander = (x: number, z: number, aside: number): number => Math.abs(aside) + 0.95 * (noise(x * 0.4 + (aside > 0 ? 40 : 0), z * 0.4) - 0.5) + 0.35 * (noise(x * 1.3, z * 1.3) - 0.5) + 0.12 * (noise(x * 2.4, z * 2.4) - 0.5);
/** Le fossé se creuse et s’efface par endroits : un bord régulier ferait trottoir. */
const dug = (x: number, z: number, aside: number): number => 0.35 + 0.65 * smoothstep(0.3, 0.6, noise(x * 0.33 + (aside > 0 ? 17 : 0), z * 0.33 + 9));
const near = (at: number, middle: number, width: number): number => Math.exp(-(((at - middle) / width) ** 2));

const THE_ROAD: Road = {
  points: trailBy(56),
  asides: Array.from({ length: 41 }, (_, index) => ((index - 20) / 20) * ROAD.edge),
  height: (x, z, aside) => {
    const at = wander(x, z, aside);
    const relief = 0.07 * near(at, 0, 0.3) - 0.12 * near(Math.abs(aside), ROAD.rut, 0.18) - dug(x, z, aside) * (0.15 * near(at, ROAD.ditch, 0.2) - 0.1 * near(at, ROAD.ditch + 0.5, 0.3));
    return land(x, z) + 0.05 + relief * (1 - inFord(x, z)) - 0.12 * smoothstep(ROAD.edge - 0.5, ROAD.edge, Math.abs(aside));
  },
  paint: (x, z, aside) => {
    const at = wander(x, z, aside);
    const field = paint(x, z, 0);
    const dust = blend(DUST, DRY_EARTH, smoothstep(0.35, 0.7, roughNoise(x * 0.8, z * 0.8)));
    const rutted = blend(dust, RUT, 0.75 * near(Math.abs(aside) + 0.12 * (noise(x * 0.7, z * 0.7) - 0.5), ROAD.rut, 0.17));
    // Un peu d’herbe tient au milieu, entre les ornières.
    const worn = blend(rutted, field, 0.8 * near(aside, 0, 0.24) * smoothstep(0.3, 0.55, noise(x * 0.4 + 8, z * 0.4)));
    const inside = blend(worn, BANK, 0.85 * dug(x, z, aside) * smoothstep(ROAD.ditch - 0.35, ROAD.ditch - 0.05, at));
    const road = blend(inside, field, smoothstep(ROAD.ditch + 0.12, ROAD.ditch + 0.35, at));
    return blend(road, blend(PALE_GRAVEL, GRAVEL, roughNoise(x * 1.7, z * 1.7)), smoothstep(0.25, 0.6, inFord(x, z)));
  },
  matter: (x, z, aside) => ({ snow: 0, stone: Math.max(inFord(x, z), wander(x, z, aside) < ROAD.ditch ? 0.6 : 0.14), haze: haze(x, z) }),
};

/** L’herbe se serre le long du fossé, des deux côtés. */
const VERGE: Tuft[] = (() => {
  const random = seeded(83);
  return THE_ROAD.points.flatMap(({ x, z }, index) => {
    const next = THE_ROAD.points[index + 1];
    if (!next || z > -4) return [];
    const flat = Math.hypot(next.x - x, next.z - z);
    return Array.from({ length: Math.ceil(flat * 26) }, (): Tuft | null => {
      const [share, side, away] = [random(), random() < 0.5 ? -1 : 1, ROAD.ditch - 0.05 + 1.5 * random() ** 1.5];
      const at = { x: mix(x, next.x, share) - ((next.z - z) / flat) * side * away, z: mix(z, next.z, share) + ((next.x - x) / flat) * side * away };
      const tuft = { ...at, yaw: random() * 6.28, height: mix(0.25, 0.75, random() ** 1.4), color: blend(STRAW[0], STRAW[1], random()) };
      return Math.abs(riverSide(at.x, at.z)) > halfWidth(at.x) + 1.6 ? tuft : null;
    }).filter((tuft) => tuft !== null);
  });
})();
/** Des pierres au pied du fossé. */
const ROADSIDE: Placed[] = scatter(84, 150, 'boulder', { x: [-90, 14], z: [-122, -8] }, [0.16, 0.42], (x, z) => {
  return Math.abs(fromTrail(x, z) - ROAD.ditch) < 0.45 && Math.abs(riverSide(x, z)) > halfWidth(x) + 1;
});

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
  ...scatter(73, 26, 'boulder', { x: [-40, -27], z: [-68, -48] }, [0.7, 1.6], (x, z) => Math.abs(riverSide(x, z)) < 8 && fromTrail(x, z) > 5),
  ...scatter(74, 34, 'boulder', { x: [-75, 36], z: [-105, -38] }, [0.8, 2.1], (x, z) => Math.abs(Math.abs(riverSide(x, z)) - halfWidth(x) - 0.8) < 0.8 && fromTrail(x, z) > 5),
].map((rock) => ({ ...rock, lift: Math.max(-rock.height * 0.3, riverLevel(rock.x) - 0.35 * rock.height - height(rock.x, rock.z)) }));

/** La paroi du plateau, de part et d’autre de la chute. */
const WALLS = cliffs(
  ([[-48, 8], [-36, 9.5], [-25, 10], [-14, 9], [13, 10.5], [25, 9.5], [37, 9]] as const).map(([along, tall]) => [42 + 0.8 * along + 1.2, -104 + 0.6 * along - 1.6, -0.64 + 0.3 * Math.sin(along), tall] as const)
).map((wall) => rooted({ ...wall, lift: -wall.height * 0.1 }, height));

/** Le gué du croquis : de petites pierres couvrent le remblai, et de gros rochers le tiennent des deux côtés. */
export const RUBBLE: readonly Crowded[] = scatter(86, 70, 'boulder', { x: [-42, -14], z: [-76, -48] }, [0.18, 0.55], (x, z) => inFord(x, z) > 0.35 && fromTrail(x, z) < 2.3)
  .map((stone) => ({ ...stone, lift: ROAD_BED - stone.height * 0.35, pale: 0.3 }));
export const FORD_WALL: readonly Placed[] = ([[2.9, 1.1], [4.4, 0.7]] as const).flatMap(([away, tall], row) => {
  const random = seeded(87 + row);
  return TRAIL.flatMap((point, index): Placed[] => {
    const next = TRAIL[index + 1];
    if (!next || inFord(point.x, point.z) < 0.15) return [];
    const flat = Math.hypot(next.x - point.x, next.z - point.z);
    return [-1, 1].flatMap((side): Placed[] => {
      const reach = side * (away + 0.7 * random());
      const [x, z] = [point.x - ((next.z - point.z) / flat) * reach, point.z + ((next.x - point.x) / flat) * reach];
      const [size, yaw, chance] = [tall * mix(0.8, 1.9, random()), random() * 6.28, random()];
      const foot = Math.max(height(x, z), riverLevel(x) - 0.5 * size);
      return chance < 0.4 - 0.2 * row ? [{ model: 'boulder', x, z, yaw, height: size, lift: foot - 0.12 * size - height(x, z) }] : [];
    });
  });
});

const far = (tree: Placed): Crowded => ({ ...tree, pale: 0.1 * haze(tree.x, tree.z) });
/** Là où marchent Awa et Tor, et là où passe la caméra. */
const kept = (x: number, z: number): boolean => Math.abs(x) > 2.6 || z > 12;

/** La plaine est vivante : un troupeau d’aurochs, des chevaux sauvages, et des biches près de l’eau. */
export const WILDLIFE: readonly Beast[] = [
  { animal: 'aurochs', x: 13, z: -44, yaw: 1.2, height: 1.75, act: 'graze' },
  { animal: 'aurochs', x: 16.5, z: -47, yaw: 2.6, height: 1.7, act: 'graze' },
  { animal: 'aurochs', x: 10, z: -49.5, yaw: 0.9, height: 1.65, act: 'walk', speed: 0.3 },
  { animal: 'aurochs', x: 19.5, z: -43.5, yaw: 4.4, height: 1.7, act: 'graze' },
  { animal: 'aurochs', x: 15, z: -45.6, yaw: 5.2, height: 1.15, act: 'graze' },
  { animal: 'aurochs', x: 21, z: -50, yaw: 3.9, height: 1.7, act: 'walk', speed: 0.25 },
  { animal: 'horse', x: -1, z: -54, yaw: 4.9, height: 1.55, act: 'walk', speed: 0.45 },
  { animal: 'horse', x: 2.5, z: -51.5, yaw: 4.7, height: 1.5, act: 'graze' },
  { animal: 'horse', x: 5.5, z: -55, yaw: 1.7, height: 1.55, act: 'graze' },
  { animal: 'horse', x: 1.6, z: -55.5, yaw: 4.8, height: 1.1, act: 'walk', speed: 0.45 },
  { animal: 'doe', x: -12.6, z: -44, yaw: 1.1, height: 1.5, act: 'graze' },
  { animal: 'doe', x: -15, z: -45.5, yaw: 2.3, height: 1.45, act: 'graze' },
  { animal: 'fawn', x: -13.5, z: -46.3, yaw: 5.4, height: 0.95, act: 'graze' },
];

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
      ...scatter(76, 6, 'bush', { x: [-50, 60], z: [-85, -34] }, [1, 1.8], (x, z) => riverSide(x, z) > 9 && fromTrail(x, z) > 3),
    ]),
  },
  scenery: {
    streams: [STREAM],
    beasts: WILDLIFE,
    roads: [THE_ROAD],
    sprays: STEPS.map(({ lip }) => ({ x: lip - 0.8, y: riverLevel(lip - 0.5) + 0.2, z: riverAxis(lip - 0.8) })),
    tufts: [
      ...VERGE,
      // L’autre rive aussi a son herbe, jusqu’à la lisière.
      ...growTufts(85, 15000, { x: [-95, 60], z: [-140, -52] }, [0.35, 0.85], STRAW, (x, z) => smoothstep(7, 9, -riverSide(x, z)) * (1 - 0.8 * shade(x, z)) * smoothstep(2, 3, fromTrail(x, z)) * smoothstep(0.35, 0.55, roughNoise(x * 0.1, z * 0.1))),
      ...growTufts(77, 5200, { x: [-11, 11], z: [-6, 9] }, [0.1, 0.36], STRAW, (x, z) => {
        const trodden = smoothstep(0.5, 1.8, Math.abs(x)) * 0.8 + 0.2;
        return trodden * smoothstep(0.3, 0.6, roughNoise(x * 0.6, z * 0.6));
      }),
      ...growTufts(78, 26000, { x: [-60, 75], z: [-95, -9] }, [0.3, 0.85], STRAW, (x, z) => smoothstep(6, 9, riverSide(x, z)) * smoothstep(2, 3, fromTrail(x, z)) * (0.12 + 0.88 * smoothstep(0.4, 0.6, roughNoise(x * 0.1, z * 0.1)))),
    ],
    ears: growTufts(79, 260, { x: [-9, 9], z: [-3, 5] }, [0.3, 0.55], STRAW, (x, z) => (kept(x, z) ? smoothstep(0.5, 0.65, noise(x * 0.8, z * 0.8)) : 0)),
    forest: [
      ...scatter(80, 620, 'tree', { x: [-190, 150], z: [-290, -40] }, [6.5, 10.5], wooded).map(far),
      ...scatter(81, 130, 'fir', { x: [-190, 150], z: [-290, -40] }, [7, 11.5], wooded).map(far),
      ...FALL_ROCKS,
      ...FORD_ROCKS,
      ...RUBBLE,
      ...FORD_WALL,
      ...ROADSIDE,
    ],
  },
};
