import type { GrassFreeSpot } from '../../mocup/blockout/groundWear';
import type { SunRotation } from '../../mocup/lighting';
import type { SetProp } from '../sequence';

/** Les modèles des décors d’origine, par leur nom de fichier. */
export const MODELS = {
  hut1: 'r8-h1-hutte-gauche',
  hut2: 'r8-h2-hutte-fond',
  hut3: 'r8-h3-hutte-droite',
  fallenHut: 'r8-h5-hutte-effondree',
  hutInside: 'r8-h6-interieur-hutte',
  cliff: 'r8-r3-falaise',
  emberBasket: 'r8-o15-panier-tison',
  axe: 'r8-o5-hache-pierre',
  faggot: 'r8-o16-fagot',
  fir: 'r8-v8-sapin',
  tree: 'r8-v1-arbre',
  bush: 'r8-v2-buisson',
  boulder: 'r8-r1-gros-bloc',
  bankRock: 'r8-l3-rocher-rive',
  pebbles: 'r8-r2-cailloux',
  hearth: 'r8-f1-foyer',
  hides: 'r8-s17-tas-peaux',
  stump: 'r8-v15-souche',
  waterJar: 'r8-o10-jarre-eau',
  seedJar: 'r8-s15-jarre-graines',
  bones: 'r8-s18-tas-os',
  seedBag: 'r8-s14-sac-graines',
  packBasket: 'r8-o12-hotte',
} as const;

/** Les modèles qui plient au vent. */
export const SWAYING: Readonly<Record<string, 'evergreen' | 'tree' | 'bush'>> = {
  [MODELS.fir]: 'evergreen',
  [MODELS.tree]: 'tree',
  [MODELS.bush]: 'bush',
};

/** Une couleur telle qu’on la voit à l’écran, de 0 à 1. */
export type Rgb = readonly [number, number, number];
/** Ce qu’est le sol en un point, de 0 à 1 : neige, pierraille, et l’air entre lui et la caméra. */
export type Matter = { snow: number; stone: number; haze: number };
export type Placed = { model: keyof typeof MODELS; x: number; z: number; yaw: number; height: number; lift?: number; tilt?: number; shot?: string };

/** Un îlot : un sol en relief, peint point par point, et des modèles posés. */
export type Island = {
  size: number;
  resolution: number;
  height: (x: number, z: number) => number;
  /** `steep` : 0 à plat, 1 à la verticale. */
  paint: (x: number, z: number, steep: number) => Rgb;
  props: readonly SetProp[];
  /** Donne au sol un grain et un relief de près : terre, graviers, neige. Sans elle, il est uni. */
  matter?: (x: number, z: number, steep: number) => Matter;
  /** Où la caméra s’approche : les mailles y sont `fine` fois plus serrées qu’en moyenne, et plus larges au loin. */
  focus?: { x: number; z: number; fine: number };
};

/** Une peau de bête étendue au sol. `length` : du museau à la croupe, en mètres. */
export type Pelt = { x: number; z: number; yaw: number; length: number; seed: number; back: Rgb; edge: Rgb };

/** Une empreinte de pas. `yaw` : où pointe le pied. */
export type Print = { x: number; z: number; yaw: number };

/** Une touffe d’herbe haute. */
export type Tuft = { x: number; z: number; yaw: number; height: number; color: Rgb };

/** Un cours d’eau : son axe, sa surface et sa demi-largeur, point après point. */
export type Stream = readonly { x: number; y: number; z: number; halfWidth: number }[];

/** Ce qui habille un décor sans se choisir ni se déplacer dans le studio. */
export type Scenery = {
  tufts?: readonly Tuft[];
  stream?: Stream;
  /** Un sentier au loin, là où les mailles du sol sont trop larges pour le peindre. */
  trail?: Stream;
  /** Les pieds de cascade, en hauteur absolue : l’eau y rejaillit. */
  sprays?: readonly { x: number; y: number; z: number }[];
  /** Dans l’ordre où on les étend : chacune recouvre les précédentes. */
  pelts?: readonly Pelt[];
  prints?: readonly Print[];
  /** Arbres lointains et cailloux, dessinés d’un seul coup par modèle. `pale` : l’air les éclaircit, de 0 à 1. */
  forest?: readonly (Placed & { pale?: number })[];
  /** `blown` : le vent couche la fumée. */
  smokes?: readonly { x: number; z: number; lift: number; blown?: boolean }[];
  /** Les feux qui brûlent encore : flammes, étincelles et fumée. `size` : la hauteur des flammes, en mètres. */
  fires?: readonly { x: number; z: number; size: number }[];
  /** Les modèles qui portent une braise. */
  glowing?: readonly string[];
};

/** Des collines autour de la vallée, qui s’arrête sinon au bord de son carré. */
export type Surround = {
  size: number;
  height: (x: number, z: number) => number;
  paint: Island['paint'];
};

/** Sans îlot, le décor est la vallée elle-même. */
export type CinematicSet = {
  name: string;
  label: string;
  origin: { x: number; z: number };
  island: Island | null;
  scenery?: Scenery;
  surround?: Surround;
  /** Un soleil placé et coloré pour ce décor, à la place de celui de l’heure. */
  sun?: SunRotation & { color: Rgb; intensity: number };
  /** Dans la vallée, les endroits sans herbe d’un plan. `bare` : la terre y est nue. */
  clearings?: readonly (GrassFreeSpot & { shot: string; bare?: boolean })[];
  /** Un intérieur : la neige de la saison ne se pose pas sur ce qu’il contient. */
  sheltered?: boolean;
};

/** Un modèle d’origine garde le même identifiant d’une ouverture à l’autre : sa place dans la liste. */
export function dressed(props: readonly Placed[]): SetProp[] {
  return props.map((prop, index) => ({ lift: 0, ...prop, id: `base-${index + 1}`, model: MODELS[prop.model] }));
}

export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Zone = { x: readonly [number, number]; z: readonly [number, number] };

/** Des modèles semés au hasard, toujours les mêmes, là où `keep` les accepte. */
export function scatter(
  seed: number,
  count: number,
  model: Placed['model'],
  { x: [left, right], z: [back, front] }: Zone,
  height: readonly [number, number],
  keep: (x: number, z: number) => boolean = () => true
): Placed[] {
  const random = seeded(seed);
  const props: Placed[] = [];
  for (let tries = 0; props.length < count && tries < count * 40; tries += 1) {
    const x = mix(left, right, random());
    const z = mix(back, front, random());
    const size = mix(height[0], height[1], random());
    const yaw = random() * Math.PI * 2;
    if (keep(x, z)) props.push({ model, x, z, yaw, height: size });
  }
  return props;
}

/** `density` : la part des touffes gardées en ce point, de 0 à 1. */
export function growTufts(
  seed: number,
  count: number,
  { x: [left, right], z: [back, front] }: Zone,
  height: readonly [number, number],
  colors: readonly [Rgb, Rgb],
  density: (x: number, z: number) => number
): Tuft[] {
  const random = seeded(seed);
  const tufts: Tuft[] = [];
  for (let index = 0; index < count; index += 1) {
    const x = mix(left, right, random());
    const z = mix(back, front, random());
    const [size, yaw, shade, chance] = [mix(height[0], height[1], random()), random() * Math.PI * 2, random(), random()];
    if (chance < density(x, z)) tufts.push({ x, z, yaw, height: size, color: blend(colors[0], colors[1], shade) });
  }
  return tufts;
}

/** Des pans de falaise côte à côte, enfoncés dans la pente : leur pied ne doit pas flotter. */
export function cliffs(places: ReadonlyArray<readonly [x: number, z: number, yaw: number, height: number]>): Placed[] {
  return places.map(([x, z, yaw, height]) => ({ model: 'cliff', x, z, yaw, height, lift: -height / 3 }));
}

/** Un pan de falaise s’enfonce assez pour que ses deux bouts, plus bas sur la pente, touchent aussi le sol. */
export function rooted(wall: Placed, height: Island['height']): Placed {
  const reach = wall.height * 0.78;
  const [alongX, alongZ, outX, outZ] = [Math.cos(wall.yaw), -Math.sin(wall.yaw), Math.sin(wall.yaw), Math.cos(wall.yaw)];
  const lowest = Math.min(
    ...[-1, -0.5, 0, 0.5, 1].map((end) => height(wall.x + (alongX * end + outX * 0.36) * reach, wall.z + (alongZ * end + outZ * 0.36) * reach))
  );
  return { ...wall, lift: Math.min(wall.lift ?? 0, lowest - 0.5 - height(wall.x, wall.z)) };
}

export function mix(from: number, to: number, share: number): number {
  return from + (to - from) * share;
}

export function blend(from: Rgb, to: Rgb, share: number): Rgb {
  return [mix(from[0], to[0], share), mix(from[1], to[1], share), mix(from[2], to[2], share)];
}

/** La même couleur en lumière : le moteur éclaire des quantités, pas des teintes d’écran. */
export function linear([r, g, b]: Rgb): Rgb {
  return [r ** 2.2, g ** 2.2, b ** 2.2];
}

export function smoothstep(low: number, high: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
}

/** Un bruit doux entre 0 et 1, de maille 1. */
export function noise(x: number, z: number): number {
  const [ix, iz] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [smoothstep(0, 1, x - ix), smoothstep(0, 1, z - iz)];
  return mix(mix(hash(ix, iz), hash(ix + 1, iz), u), mix(hash(ix, iz + 1), hash(ix + 1, iz + 1), u), v);
}

export function roughNoise(x: number, z: number): number {
  return noise(x, z) * 0.55 + noise(x * 2.3 + 7, z * 2.3 - 3) * 0.3 + noise(x * 5.1 - 11, z * 5.1 + 5) * 0.15;
}

function hash(x: number, z: number): number {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return value - Math.floor(value);
}
