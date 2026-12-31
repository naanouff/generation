import type { SetProp } from './sequence';

/** Les modèles des décors d’origine, par leur nom de fichier. */
const MODELS = {
  hut1: 'r8-h1-hutte-gauche',
  hut2: 'r8-h2-hutte-fond',
  hut3: 'r8-h3-hutte-droite',
  fallenHut: 'r8-h5-hutte-effondree',
  hutInside: 'r8-h6-interieur-hutte',
  cliff: 'r8-r3-falaise',
  emberBasket: 'r8-o15-panier-tison',
  fir: 'r8-v8-sapin',
  winterTree: 'r8-v12-arbre-hiver',
  tree: 'r8-v1-arbre',
  bush: 'r8-v2-buisson',
  boulder: 'r8-r1-gros-bloc',
  bankRock: 'r8-l3-rocher-rive',
  pebbles: 'r8-r2-cailloux',
  hearth: 'r8-f1-foyer',
  hides: 'r8-s17-tas-peaux',
  stump: 'r8-v15-souche',
} as const;

export type Rgb = readonly [number, number, number];

type Placed = { model: keyof typeof MODELS; x: number; z: number; yaw: number; height: number; lift?: number };

/** Un modèle d’origine garde le même identifiant d’une ouverture à l’autre : sa place dans la liste. */
function dressed(props: readonly Placed[]): SetProp[] {
  return props.map((prop, index) => ({ lift: 0, ...prop, id: `base-${index + 1}`, model: MODELS[prop.model] }));
}

/** Un îlot de blocking : un sol carré en relief, des modèles posés. */
export type Island = {
  size: number;
  resolution: number;
  color: Rgb;
  height: (x: number, z: number) => number;
  props: readonly SetProp[];
};

/** Sans îlot, le décor est la vallée elle-même. */
export type CinematicSet = {
  name: string;
  label: string;
  origin: { x: number; z: number };
  island: Island | null;
  /** Un intérieur : la neige de la saison ne se pose pas sur ce qu’il contient. */
  sheltered?: boolean;
};

function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Des modèles semés au hasard, toujours les mêmes, là où `keep` les accepte. */
function scatter(
  seed: number,
  count: number,
  model: Placed['model'],
  reach: number,
  height: readonly [number, number],
  keep: (x: number, z: number) => boolean
): Placed[] {
  const random = seeded(seed);
  const props: Placed[] = [];
  for (let tries = 0; props.length < count && tries < count * 40; tries += 1) {
    const x = (random() * 2 - 1) * reach;
    const z = (random() * 2 - 1) * reach;
    const size = height[0] + random() * (height[1] - height[0]);
    const yaw = random() * Math.PI * 2;
    if (keep(x, z)) props.push({ model, x, z, yaw, height: size });
  }
  return props;
}

/** Le fond d’une vallée étroite de haute montagne : des pentes raides de chaque côté, une crête au fond. */
function mountainHeight(x: number, z: number): number {
  const side = Math.max(0, Math.abs(x) - 12);
  const back = Math.max(0, -z - 25);
  return 0.18 * side ** 1.5 + 0.12 * back ** 1.4 + 0.6 * Math.sin(x * 0.21) * Math.cos(z * 0.17);
}

/** Trois huttes ont cédé sous l’hiver ; celle d’Awa, la dernière, tient encore. */
const HUT_MODELS = ['hut1', 'fallenHut', 'hut3', 'fallenHut', 'fallenHut', 'hut2'] as const;

const HUTS: readonly Placed[] = [0, 1, 2, 3, 4, 5].map((index) => {
  const angle = (index / 6) * Math.PI * 2 + 0.3;
  const radius = 7 + (index % 2) * 1.5;
  return {
    model: HUT_MODELS[index]!,
    x: Math.sin(angle) * radius,
    z: Math.cos(angle) * radius,
    yaw: angle + Math.PI,
    height: 2.6,
  };
});

/** Des pans de falaise côte à côte, enfoncés dans la pente : leur pied ne doit pas flotter. */
function cliffs(places: ReadonlyArray<readonly [x: number, z: number, yaw: number, height: number]>): Placed[] {
  return places.map(([x, z, yaw, height]) => ({ model: 'cliff', x, z, yaw, height, lift: -height / 3 }));
}

/** Une pente qui descend vers la gauche, à la fonte des neiges, le long d’un torrent. */
function slopeHeight(x: number, z: number): number {
  return 0.42 * x + 0.04 * z * z * 0.1 + 0.5 * Math.sin(z * 0.3 + x * 0.1);
}

function gentleHeight(x: number, z: number): number {
  return 0.35 * Math.sin(x * 0.13) * Math.cos(z * 0.11);
}

const TORRENT_Z = 3;

export const CINEMATIC_SETS: Readonly<Record<string, CinematicSet>> = {
  combe: { name: 'combe', label: 'La Combe', origin: { x: 0, z: 0 }, island: null },
  'mountain-camp': {
    name: 'mountain-camp',
    label: 'Le camp de la montagne',
    origin: { x: 400, z: 0 },
    island: {
      size: 160,
      resolution: 129,
      color: [0.9, 0.92, 0.96],
      height: mountainHeight,
      props: dressed([
        ...HUTS,
        ...scatter(11, 70, 'winterTree', 75, [5, 9], (x, z) => Math.abs(x) > 16 || z < -30),
        ...scatter(12, 18, 'boulder', 60, [0.8, 2.2], (x, z) => Math.hypot(x, z) > 12),
        ...cliffs([
          [-22, -44, 0.2, 17],
          [2, -47, 0, 20],
          [25, -43, -0.25, 16],
          [-37, -24, 1.2, 18],
          [-40, 2, 1.6, 15],
          [38, -22, -1.25, 19],
          [41, 4, -1.6, 16],
        ]),
      ]),
    },
  },
  'hut-interior': {
    name: 'hut-interior',
    label: 'L’intérieur de la hutte',
    origin: { x: 400, z: 300 },
    sheltered: true,
    island: {
      size: 14,
      resolution: 9,
      color: [0.2, 0.15, 0.11],
      height: () => 0,
      props: dressed([
        { model: 'hearth', x: 0, z: 0, yaw: 0, height: 0.35 },
        { model: 'hides', x: -1.7, z: 0.4, yaw: 0.4, height: 0.45 },
        { model: 'hides', x: -1.5, z: -0.9, yaw: 2.1, height: 0.4 },
        { model: 'hutInside', x: -0.7, z: -0.7, yaw: Math.PI / 4, height: 4.8 },
        // La même, un peu plus grande, derrière : elle bouche le jour entre les peaux.
        { model: 'hutInside', x: -0.7, z: -0.7, yaw: Math.PI / 4 + 0.08, height: 5.1 },
        { model: 'emberBasket', x: 0.62, z: 0.55, yaw: 0.8, height: 0.18 },
      ]),
    },
  },
  'torrent-slope': {
    name: 'torrent-slope',
    label: 'La pente du torrent',
    origin: { x: 700, z: 0 },
    island: {
      size: 120,
      resolution: 97,
      color: [0.56, 0.6, 0.44],
      height: slopeHeight,
      props: dressed([
        ...scatter(21, 26, 'bankRock', 50, [0.6, 1.6], (_x, z) => Math.abs(z - TORRENT_Z) < 2.5),
        ...scatter(22, 40, 'fir', 55, [5, 8], (_x, z) => Math.abs(z - TORRENT_Z) > 8),
        ...scatter(23, 14, 'boulder', 45, [1, 2.4], (_x, z) => Math.abs(z - TORRENT_Z) > 4),
        ...cliffs([
          [-22, -36, 0.1, 18],
          [4, -39, -0.1, 21],
          [30, -36, -0.2, 19],
        ]),
      ]),
    },
  },
  'forest-dusk': {
    name: 'forest-dusk',
    label: 'La halte en forêt',
    origin: { x: 1000, z: 0 },
    island: {
      size: 100,
      resolution: 65,
      color: [0.34, 0.4, 0.23],
      height: gentleHeight,
      props: dressed([
        { model: 'boulder', x: 0, z: -3, yaw: 0.6, height: 2.6 },
        ...scatter(31, 60, 'tree', 45, [5, 8], (x, z) => Math.hypot(x, z) > 6),
        ...scatter(32, 30, 'bush', 40, [0.6, 1.2], (x, z) => Math.hypot(x, z) > 3),
        ...scatter(33, 6, 'stump', 20, [0.4, 0.6], (x, z) => Math.hypot(x, z) > 4),
        { model: 'emberBasket', x: 0.2, z: 0.55, yaw: 0, height: 0.18 },
      ]),
    },
  },
  path: {
    name: 'path',
    label: 'Le chemin',
    origin: { x: 1300, z: 0 },
    island: {
      size: 80,
      resolution: 65,
      color: [0.5, 0.54, 0.34],
      height: gentleHeight,
      props: dressed([
        ...scatter(41, 40, 'pebbles', 30, [0.15, 0.3], (_x, z) => Math.abs(z) < 1.2),
        ...scatter(42, 30, 'bush', 35, [0.6, 1.2], (_x, z) => Math.abs(z) > 3),
        ...scatter(43, 24, 'tree', 38, [5, 8], (_x, z) => Math.abs(z) > 9),
      ]),
    },
  },
};

export function cinematicSet(name: string): CinematicSet | null {
  return CINEMATIC_SETS[name] ?? null;
}

/** La hauteur du sol d’un îlot, en coordonnées du monde ; la vallée a la sienne. */
export function setGroundAt(set: CinematicSet, x: number, z: number): number | null {
  return set.island ? set.island.height(x - set.origin.x, z - set.origin.z) : null;
}

/** Les modèles d’un décor : ceux que la séquence a recomposés, sinon ceux d’origine. */
export function setProps(sets: Readonly<Record<string, readonly SetProp[]>>, name: string): readonly SetProp[] {
  return sets[name] ?? cinematicSet(name)?.island?.props ?? [];
}
