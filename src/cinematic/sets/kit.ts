import type { GrassFreeSpot } from '../../mocup/blockout/groundWear';
import type { SunRotation } from '../../mocup/lighting';
import type { Beast } from '../beasts';
import type { Fish } from '../fish';
import type { SetProp, Vec3 } from '../sequence';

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
  womanTunic: 'r8-o17-tunique-sol-femme',
  manTunic: 'r8-o18-tunique-sol-homme',
  stick: 'r8-o13-baton',
  fir: 'r8-v8-sapin',
  tree: 'r8-v1-arbre',
  bush: 'r8-v2-buisson',
  flowers: 'r8-v4-fleurs',
  wildCarrot: 'r8-v11-carotte-sauvage',
  sprout: 'r8-v17-pousse',
  boulder: 'r8-r1-gros-bloc',
  bankRock: 'r8-l3-rocher-rive',
  pebbles: 'r8-r2-cailloux',
  hearth: 'r8-f1-foyer',
  hides: 'r8-s17-tas-peaux',
  aurochsHide: 'r8-o19-peau-aurochs',
  deerHide: 'r8-o20-peau-cerf',
  sheepHide: 'r8-o21-peau-mouton',
  stump: 'r8-v15-souche',
  waterJar: 'r8-o10-jarre-eau',
  seedJar: 'r8-s15-jarre-graines',
  bones: 'r8-s18-tas-os',
  seedBag: 'r8-s14-sac-graines',
  packBasket: 'r8-o12-hotte',
} as const;

/** Les modèles qui plient au vent. */
export const SWAYING: Readonly<Record<string, 'evergreen' | 'tree' | 'bush' | 'flower'>> = {
  [MODELS.fir]: 'evergreen',
  [MODELS.tree]: 'tree',
  [MODELS.bush]: 'bush',
  [MODELS.flowers]: 'flower',
  [MODELS.wildCarrot]: 'flower',
  [MODELS.sprout]: 'flower',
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

/** Une touffe d’herbe haute. */
export type Tuft = { x: number; z: number; yaw: number; height: number; color: Rgb };

/** Jusqu’où une petite plante haute de 1 s’étend sur le côté, vent compris. */
export const REACH = { lawn: 1.3, daisy: 0.8, dandelion: 1.35 };

/** En mètres : jusqu’où tout reste, et d’où il n’y a plus rien. */
const CLOSE = { all: 1.2, none: 6 };
/** La part des petites plantes à garder, vues de cette distance. */
export const closeShare = (distance: number): number => 1 - smoothstep(CLOSE.all, CLOSE.none, distance);

/** Un cours d’eau : son axe, sa surface et sa demi-largeur, point après point. */
export type Stream = readonly { x: number; y: number; z: number; halfWidth: number }[];

export type Crowded = Placed & { pale?: number; shadow?: boolean };

/**
 * Un chemin de loin : le sol y est trop peu serré pour un bord net, alors il a son propre ruban, aux mailles fines.
 * `aside` : la distance au milieu, en mètres, négative à gauche du sens de la marche.
 */
export type Road = {
  points: readonly { x: number; z: number }[];
  asides: readonly number[];
  height: (x: number, z: number, aside: number) => number;
  paint: (x: number, z: number, aside: number) => Rgb;
  matter: (x: number, z: number, aside: number) => Matter;
};

/** Une eau claire : on voit son lit. `depth` : de 0, au bord, à 1. */
export type ClearWater = Pick<Island, 'size' | 'resolution' | 'focus'> & { level: number; depth: (x: number, z: number) => number };

/** Ce qui habille un décor sans se choisir ni se déplacer dans le studio. */
export type Scenery = {
  tufts?: readonly Tuft[];
  /**
   * D’où l’on regarde de tout près l’herbe rase, les pâquerettes et les galets de ce décor. Quand la caméra s’éloigne, ils s’en vont, les derniers de leur liste d’abord.
   * De loin, de si petits brins dessineraient une tache.
   */
  closeUp?: { x: number; z: number };
  /** De l’herbe rase et fine, pour un sol vu de tout près. */
  lawn?: readonly Tuft[];
  /** La même, couchée au ras du sol. */
  pressed?: readonly Tuft[];
  daisies?: readonly Tuft[];
  dandelions?: readonly Tuft[];
  /** Des graminées montées en épi. */
  ears?: readonly Tuft[];
  streams?: readonly Stream[];
  roads?: readonly Road[];
  /** Des galets roulés, enfoncés à moitié. `height` : leur longueur. */
  pebbles?: readonly Tuft[];
  clearWater?: ClearWater;
  /** Des poissons, sous une eau à cette hauteur. */
  shoal?: { level: number; fish: readonly Fish[] };
  /** Des bêtes : au sol, ou sur l’eau claire. */
  beasts?: readonly Beast[];
  /** Où tombent les gouttes quand il pleut : le sol ou l’eau. Les modèles posés à moins de `reach` mètres de `around` les reçoivent aussi. */
  rained?: { drops: readonly Vec3[]; around: { x: number; z: number }; reach: number };
  /** Les pieds de cascade, en hauteur absolue : l’eau y rejaillit. */
  sprays?: readonly { x: number; y: number; z: number }[];
  /** La neige garde l’empreinte des pas, là où un acteur vient de marcher. */
  prints?: boolean;
  /** Arbres lointains et cailloux, dessinés d’un seul coup par modèle. `pale` : l’air les éclaircit, de 0 à 1. `shadow` : assez près pour que leur ombre compte. */
  forest?: readonly Crowded[];
  /** `blown` : le vent couche la fumée. */
  smokes?: readonly { x: number; z: number; lift: number; blown?: boolean }[];
  /** Les feux qui brûlent encore : flammes, étincelles et fumée. `size` : la hauteur des flammes, en mètres. */
  fires?: readonly { x: number; z: number; size: number }[];
  /** Un chemin sec et un long voyage : chaque pas lève de la poussière, et une semelle de Tor se décolle. */
  wornWay?: boolean;
  /** Un feu qu’on ne voit pas : sa lueur passe par une porte, `lift` mètres au-dessus du sol, pendant un seul plan. `width` : la largeur de l’ouverture. */
  doorways?: readonly { x: number; z: number; lift: number; width: number; shot: string }[];
  /** Le jour froid qui entre par une ouverture : de `from`, en hauteur, à `to`, au sol. `radius` : sa largeur au sol. On ne le voit que dans la brume. */
  beam?: { from: Vec3; to: Vec3; radius: number };
  /** Les modèles qui portent une braise. */
  glowing?: readonly string[];
};

/** Des collines autour de la vallée, qui s’arrête sinon au bord de son carré. */
export type Surround = {
  size: number;
  height: (x: number, z: number) => number;
  paint: Island['paint'];
};

/** Chaque décor a son centre à l’origine du monde. Sans îlot, le décor est la vallée elle-même. */
export type CinematicSet = {
  name: string;
  label: string;
  island: Island | null;
  /** Où se posent les pieds, là où ce n’est pas le sol : le dessus des pierres d’un gué. */
  footing?: Island['height'];
  scenery?: Scenery;
  surround?: Surround;
  /** Un soleil placé et coloré pour ce décor, à la place de celui de l’heure. */
  sun?: SunRotation & { color: Rgb; intensity: number };
  /** Dans la vallée, les endroits sans herbe d’un plan. `bare` : la terre y est nue. */
  clearings?: readonly (GrassFreeSpot & { shot: string; bare?: boolean })[];
  /** Un intérieur : la neige de la saison ne se pose pas sur ce qu’il contient. */
  sheltered?: boolean;
  /** Une pièce dans un décor de plein air : ce qu’elle contient est à l’abri de la neige, et les pas n’y marquent pas. */
  room?: { x: number; z: number; radius: number };
};

/** Ce point est-il sous le toit de la pièce du décor ? */
export const indoors = ({ room }: CinematicSet, x: number, z: number): boolean => room !== undefined && Math.hypot(x - room.x, z - room.z) < room.radius;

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

type Wall = readonly [x: number, z: number, yaw: number, height: number];

/** Des pans de falaise côte à côte, enfoncés dans la pente : leur pied ne doit pas flotter. */
export function cliffs(places: readonly Wall[]): Placed[] {
  return places.map(([x, z, yaw, height]) => ({ model: 'cliff', x, z, yaw, height, lift: -height / 3 }));
}

/** Ce point est-il dans l’emprise d’un pan de falaise, à `margin` mètres près ? */
export function insideCliff(x: number, z: number, [atX, atZ, yaw, height]: Wall, margin: number): boolean {
  const [dx, dz, cos, sin] = [x - atX, z - atZ, Math.cos(yaw), Math.sin(yaw)];
  return Math.abs(dx * cos - dz * sin) < height * 0.78 + margin && Math.abs(dx * sin + dz * cos) < height * 0.28 + margin;
}

/** Un sapin pousse hors de la roche, et ses branches n’y entrent pas : les plus larges font 3,8 m de rayon. */
export const offRock = (x: number, z: number, walls: readonly Wall[]): boolean => !walls.some((wall) => insideCliff(x, z, wall, 3.8));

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

type Knot = readonly [x: number, value: number];

/** Une courbe souple qui passe par des points rangés selon x, et file droit au-delà. */
export function curve(knots: readonly Knot[]): (x: number) => number {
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

/** La distance à une courbe qui suit x, mesurée en travers et signée : positive vers les z croissants. */
export function across(axis: (x: number) => number, x: number, z: number): number {
  const slope = axis(x + 0.25) - axis(x - 0.25);
  return (z - axis(x)) / Math.hypot(1, slope * 2);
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
