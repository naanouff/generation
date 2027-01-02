import type { AnimalKind } from './animals';
import type { Job } from './inhabitants';
import type { ResourceNodeKind } from './resourceNodes';
import type { WorldPoint } from './structures';

/** Un gisement du départ. */
export type Deposit = WorldPoint & {
  readonly kind: ResourceNodeKind;
  readonly yaw: number;
  readonly scale?: number;
  /** De 0 à 1 : un jeune arbre est trop petit pour être abattu, il grandit pendant la partie. */
  readonly growth?: number;
  /** L’autre rive : on y passe à gué, ou sur la glace en hiver. */
  readonly farBank?: boolean;
};

/** Le sol remonte à partir de cette distance du centre, sur `span` mètres. */
type Rim = { readonly from: number; readonly span: number; readonly rise: number };

/**
 * Tout ce qui fait une vallée. Le jeu, la scène et les shaders ne lisent la leur qu’ici.
 * En mètres : x vers l’est, z vers l’aval. Le camp est au centre.
 */
export type ValleyDescription = {
  /** Côté du carré dessiné. */
  readonly size: number;
  /** Jusqu’où l’on marche, puis jusqu’où l’on peut bâtir, depuis le camp. */
  readonly walkRadius: number;
  readonly buildRadius: number;
  readonly relief: {
    readonly seeds: { readonly roll: number; readonly warp: number };
    readonly maxHeight: number;
    /** Hauteur de la prairie au-dessus de l’eau. */
    readonly bankRise: number;
    /** Le replat où tient le village. */
    readonly plateau: { readonly height: number; readonly radius: number; readonly fade: number };
    readonly rims: { readonly west: Rim; readonly east: Rim; readonly ends: Rim };
  };
  readonly river: {
    /** De la source à la grotte. z augmente toujours : les shaders lisent le lit d’après z. */
    readonly course: readonly WorldPoint[];
    readonly waterHalfWidth: number;
    readonly bankHalfWidth: number;
    readonly depth: number;
    readonly terrainUpstream: number;
    readonly terrainDownstream: number;
    readonly waterUpstream: number;
    readonly waterDownstream: number;
  };
  /** Haut-fond où l’on traverse à pied, face à la forêt de l’autre rive. */
  readonly ford: WorldPoint & { readonly halfLength: number; readonly waterDepth: number };
  /** Par où l’on entre dans la vallée à pied, et par où l’on en repart. */
  readonly road: WorldPoint;
  readonly camp: {
    readonly fire: WorldPoint;
    /** Où se dresse la grande hutte, si le camp s’y est serré. */
    readonly commonHut: WorldPoint;
    readonly huts: readonly (WorldPoint & { readonly yaw: number })[];
    readonly posts: Readonly<Record<Job, WorldPoint>>;
    readonly woodStock: WorldPoint;
    readonly foodStock: WorldPoint;
    readonly stoneStock: WorldPoint;
    /** Où le sac de graines attend, contre les vivres. */
    readonly seedSack: WorldPoint;
    readonly waterStock: WorldPoint;
    readonly hideStock: WorldPoint;
  };
  /** L’ordre compte : il donne leur numéro aux gisements d’une partie. */
  readonly deposits: readonly Deposit[];
  /** Où vit chaque bête. L’ordre compte aussi. */
  readonly game: readonly (WorldPoint & { readonly kind: AnimalKind })[];
};

const CAMP_BANK: readonly Deposit[] = [
  { kind: 'broadleaf_tree', x: 18.4, z: -12.2, yaw: 0.3 },
  { kind: 'fir_tree', x: 21.1, z: -9.4, yaw: 1.1 },
  { kind: 'broadleaf_tree', x: 16.8, z: -6.1, yaw: 2.0 },
  { kind: 'fir_tree', x: 22.6, z: -4.8, yaw: 0.7 },
  { kind: 'broadleaf_tree', x: 19.2, z: -1.6, yaw: 1.6 },
  { kind: 'fir_tree', x: 23.4, z: 1.2, yaw: 2.4 },
  { kind: 'broadleaf_tree', x: 17.5, z: 3.8, yaw: 0.2 },
  { kind: 'fir_tree', x: 21.8, z: 6.1, yaw: 1.4 },
  { kind: 'broadleaf_tree', x: 18.9, z: 9.4, yaw: 2.7 },
  { kind: 'fir_tree', x: 22.2, z: 12.1, yaw: 0.9 },
  { kind: 'broadleaf_tree', x: 15.6, z: 14.6, yaw: 1.8 },
  { kind: 'fir_tree', x: 19.8, z: 16.8, yaw: 0.5 },
  { kind: 'broadleaf_tree', x: 24.1, z: -14.6, yaw: 2.2 },
  { kind: 'fir_tree', x: 25.4, z: 8.2, yaw: 1.3 },
  { kind: 'broadleaf_tree', x: 14.8, z: -15.4, yaw: 0.8 },
  { kind: 'fir_tree', x: 26.2, z: -2.4, yaw: 2.9 },
  { kind: 'berry_bush', x: 12.4, z: -8.6, yaw: 0.4 },
  { kind: 'berry_bush', x: 13.8, z: -3.2, yaw: 1.2 },
  { kind: 'berry_bush', x: 12.1, z: 2.6, yaw: 2.1 },
  { kind: 'berry_bush', x: 14.2, z: 7.4, yaw: 0.6 },
  { kind: 'berry_bush', x: 11.6, z: 11.8, yaw: 1.7 },
  { kind: 'berry_bush', x: 15.1, z: -12.8, yaw: 2.5 },
  { kind: 'berry_bush', x: 13.3, z: 15.2, yaw: 0.9 },
  { kind: 'mushroom_patch', x: 17.2, z: -10.4, yaw: 0.3 },
  { kind: 'mushroom_patch', x: 20.4, z: -7.1, yaw: 1.5 },
  { kind: 'mushroom_patch', x: 16.4, z: 1.1, yaw: 2.2 },
  { kind: 'mushroom_patch', x: 19.6, z: 5.2, yaw: 0.8 },
  { kind: 'mushroom_patch', x: 17.8, z: 11.6, yaw: 1.9 },
  { kind: 'mushroom_patch', x: 21.3, z: 14.2, yaw: 2.6 },
  { kind: 'wild_carrot', x: 9.8, z: -6.4, yaw: 0.2 },
  { kind: 'wild_carrot', x: 10.6, z: -1.8, yaw: 1.1 },
  { kind: 'wild_carrot', x: 9.4, z: 4.2, yaw: 2.0 },
  { kind: 'wild_carrot', x: 11.2, z: 8.8, yaw: 0.7 },
  { kind: 'wild_carrot', x: 8.9, z: 13.1, yaw: 1.6 },
  { kind: 'wild_carrot', x: 10.1, z: -11.2, yaw: 2.4 },
  { kind: 'stone_boulder', x: 8.6, z: -14.8, yaw: 0.4 },
  { kind: 'stone_outcrop', x: 12.8, z: 17.4, yaw: 1.3 },
  { kind: 'stone_boulder', x: 25.8, z: 4.6, yaw: 2.1 },
  { kind: 'stone_outcrop', x: 7.9, z: 6.6, yaw: 0.5 },
  { kind: 'stone_boulder', x: 26.4, z: -8.1, yaw: 1.8 },
  { kind: 'stone_outcrop', x: 14.6, z: -17.2, yaw: 2.7 },
  { kind: 'stone_boulder', x: 23.7, z: 17.6, yaw: 0.9 },
  { kind: 'nest', x: 10.4, z: 6.2, yaw: 0.4 },
  { kind: 'nest', x: 11.8, z: -4.6, yaw: 1.9 },
  { kind: 'nest', x: 7.2, z: 16.2, yaw: 2.6 },
  { kind: 'nest', x: 11.4, z: -14.2, yaw: 1.2 },
  { kind: 'berry_bush', x: 1.2, z: -22.3, yaw: 0.8, scale: 1 },
  { kind: 'berry_bush', x: 19.3, z: -20.2, yaw: 2.2, scale: 0.9 },
  { kind: 'berry_bush', x: 9.6, z: -13.4, yaw: 1.4, scale: 1.1 },
  { kind: 'berry_bush', x: 20.2, z: -12.4, yaw: 0.3, scale: 0.95 },
  { kind: 'berry_bush', x: 11.4, z: 0.9, yaw: 2.7, scale: 1.05 },
  { kind: 'berry_bush', x: 19.5, z: 0.6, yaw: 1.1, scale: 0.9 },
  { kind: 'berry_bush', x: -0.3, z: 15.1, yaw: 1.9, scale: 1.1 },
  { kind: 'stone_outcrop', x: -2.8, z: -19.2, yaw: 0.6, scale: 0.9 },
  { kind: 'stone_outcrop', x: 4.2, z: -23.4, yaw: 2.1, scale: 1.1 },
  { kind: 'stone_outcrop', x: 2.4, z: 13.2, yaw: 1.2, scale: 0.85 },
  { kind: 'stone_outcrop', x: 3.9, z: 21.4, yaw: 2.8, scale: 1 },
  { kind: 'stone_outcrop', x: 27.2, z: -1.3, yaw: 0.4, scale: 0.95 },
  { kind: 'stone_boulder', x: 3.2, z: -14.2, yaw: 0.7, scale: 0.9 },
  { kind: 'stone_boulder', x: 13.6, z: -10.6, yaw: 2.4, scale: 1.1 },
  { kind: 'stone_boulder', x: -6.65, z: -0.04, yaw: 2.72, scale: 0.88 },
];

const FAR_BANK: readonly Deposit[] = [
  { kind: 'fir_tree', x: -23, z: -5.1, yaw: 3.5, scale: 1.35 },
  { kind: 'fir_tree', x: -20.5, z: -5.1, yaw: 3.5, scale: 1.01 },
  { kind: 'fir_tree', x: -18.1, z: -4.3, yaw: 4.7, scale: 1.26 },
  { kind: 'broadleaf_tree', x: -27.5, z: -1.4, yaw: 0.8, scale: 0.93 },
  { kind: 'fir_tree', x: -23.3, z: -2.2, yaw: 1.1, scale: 1.17 },
  { kind: 'broadleaf_tree', x: -21.1, z: -2.6, yaw: 0.7, scale: 1.27 },
  { kind: 'broadleaf_tree', x: -17.6, z: -1.5, yaw: 6.2, scale: 0.95 },
  { kind: 'fir_tree', x: -25, z: -0.3, yaw: 1, scale: 1.14 },
  { kind: 'fir_tree', x: -23.2, z: 1.2, yaw: 3.6, scale: 0.85 },
  { kind: 'broadleaf_tree', x: -16.4, z: 1.6, yaw: 1.6, scale: 1.34 },
  { kind: 'broadleaf_tree', x: -21.4, z: 2.9, yaw: 5.7, scale: 1.05 },
  { kind: 'broadleaf_tree', x: -18.3, z: 4, yaw: 5.1, scale: 1.23 },
  { kind: 'broadleaf_tree', x: -15.7, z: 3.9, yaw: 0.1, scale: 0.97 },
  { kind: 'fir_tree', x: -25.4, z: 4.9, yaw: 3.2, scale: 0.98 },
  { kind: 'fir_tree', x: -21.9, z: 6.5, yaw: 2.3, scale: 1 },
  { kind: 'broadleaf_tree', x: -22.8, z: 9, yaw: 2.5, scale: 1.3 },
  { kind: 'broadleaf_tree', x: -19.2, z: 8, yaw: 1.9, scale: 0.78 },
  { kind: 'broadleaf_tree', x: -18.8, z: 10.8, yaw: 1.8, scale: 1.02 },
  { kind: 'fir_tree', x: -19.8, z: 13.6, yaw: 3.9, scale: 1.26 },
  { kind: 'fir_tree', x: -23.4, z: 14.4, yaw: 2.1, scale: 1.36 },
  { kind: 'fir_tree', x: -16, z: 16.2, yaw: 3.7, scale: 1.14 },
  { kind: 'broadleaf_tree', x: -22, z: 17, yaw: 1.3, scale: 0.94 },
  { kind: 'broadleaf_tree', x: -18.1, z: 16.9, yaw: 4.3, scale: 0.99 },
  { kind: 'berry_bush', x: -14, z: -0.6, yaw: 0.5, scale: 1 },
  { kind: 'berry_bush', x: -20.6, z: -8, yaw: 1.7, scale: 1.05 },
  { kind: 'stone_outcrop', x: -18.2, z: -15.6, yaw: 1.1, scale: 1.1 },
  { kind: 'stone_outcrop', x: -17.4, z: -9.2, yaw: 2.5, scale: 0.9 },
  { kind: 'stone_outcrop', x: -16.9, z: 21.3, yaw: 0.3, scale: 1 },
  { kind: 'stone_boulder', x: -22.2, z: 7.6, yaw: 1.9, scale: 1.1 },
  { kind: 'stone_boulder', x: -15.35, z: -22.05, yaw: 0.66, scale: 0.84 },
  { kind: 'stone_boulder', x: -13.34, z: 12.18, yaw: 4.56, scale: 0.69 },
];

const YOUNG_TREES: readonly Deposit[] = [
  { kind: 'broadleaf_tree', x: 13.2, z: -6, yaw: 0.9, growth: 0.3 },
  { kind: 'fir_tree', x: 20.6, z: 2.9, yaw: 2.3, growth: 0.2 },
  { kind: 'broadleaf_tree', x: 16.6, z: 7, yaw: 1.5, growth: 0.4 },
  { kind: 'fir_tree', x: 22.4, z: -12.6, yaw: 0.4, growth: 0.35 },
  { kind: 'fir_tree', x: 17, z: -15, yaw: 1.9, growth: 0.45 },
  { kind: 'broadleaf_tree', x: 10.2, z: 19, yaw: 2.8, growth: 0.2 },
  { kind: 'broadleaf_tree', x: -20, z: -10.6, yaw: 0.6, growth: 0.35, farBank: true },
];

export const VALLEY: ValleyDescription = {
  size: 80,
  walkRadius: 30,
  buildRadius: 32,
  relief: {
    seeds: { roll: 11, warp: 19 },
    maxHeight: 6,
    bankRise: 0.38,
    plateau: { height: 3.02, radius: 12.4, fade: 3.4 },
    rims: {
      west: { from: 27, span: 9, rise: 0.22 },
      east: { from: 25, span: 9, rise: 0.22 },
      ends: { from: 29, span: 8, rise: 0.12 },
    },
  },
  river: {
    course: [
      { x: -10, z: -36 },
      { x: -13, z: -22 },
      { x: -11, z: -10 },
      { x: -9, z: 0 },
      { x: -11, z: 12 },
      { x: -7, z: 24 },
      { x: -3, z: 36 },
    ],
    waterHalfWidth: 2.05,
    bankHalfWidth: 4.6,
    depth: 0.32,
    terrainUpstream: 2.78,
    terrainDownstream: 2.42,
    waterUpstream: 2.28,
    waterDownstream: 1.92,
  },
  ford: { x: -9.8, z: -4, halfLength: 1.5, waterDepth: 0.09 },
  road: { x: 7, z: -28 },
  camp: {
    fire: { x: 0, z: 0 },
    commonHut: { x: 5, z: -9 },
    huts: [
      { x: -4.2, z: -2.4, yaw: 0.4 },
      { x: 4.6, z: -1.8, yaw: -0.5 },
      { x: 1.4, z: 4.4, yaw: 2.6 },
    ],
    posts: {
      gathering: { x: 11.5, z: 3.2 },
      hunting: { x: 2.4, z: 12.4 },
      fishing: { x: -7.7, z: 12 },
      wood: { x: -7.8, z: 1.8 },
      stone: { x: 8.2, z: -4.6 },
      water: { x: -5.8, z: 5.2 },
      drying: { x: -3.8, z: 7.4 },
      scraping: { x: -4.4, z: 7.9 },
      sewing: { x: -0.6, z: -2.8 },
      care: { x: 1.4, z: 1.5 },
      building: { x: 3.6, z: 6.8 },
    },
    woodStock: { x: -2.6, z: 2.2 },
    foodStock: { x: 2.8, z: 2.4 },
    seedSack: { x: 3.5, z: 1.7 },
    stoneStock: { x: 0.2, z: 3.4 },
    waterStock: { x: 4.9, z: 3.6 },
    hideStock: { x: -1.6, z: -4.2 },
  },
  deposits: [...CAMP_BANK, ...FAR_BANK.map((deposit) => ({ ...deposit, farBank: true })), ...YOUNG_TREES],
  game: [
    { kind: 'rabbit', x: 3, z: 15.5 },
    { kind: 'rabbit', x: -1, z: -12.5 },
    { kind: 'rabbit', x: -5, z: -18 },
    { kind: 'rabbit', x: 6.5, z: -20.5 },
    { kind: 'deer', x: 3, z: 21.5 },
    { kind: 'deer', x: -2, z: -23.5 },
    { kind: 'deer', x: 9, z: 20.5 },
    { kind: 'boar', x: 12, z: -22 },
    { kind: 'boar', x: 14, z: 21.5 },
    // Au bord de l’eau : tantôt sur la berge, tantôt sur la rivière.
    { kind: 'duck', x: -8.6, z: 8 },
    { kind: 'duck', x: -9.2, z: 11.5 },
    { kind: 'duck', x: -10.6, z: -13 },
  ],
};
