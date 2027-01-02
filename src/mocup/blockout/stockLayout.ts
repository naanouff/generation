import { FOOD_IDS, HIDE_IDS, type ResourceAmounts, type ResourceId } from '../../game/model/resources';

/** Les pièces du modèle des réserves. Chaque aliment porte le nom de sa ressource. */
export const STOCK_PIECES = [
  'log',
  'stone',
  'firewood',
  'beam',
  'plank',
  'jar',
  'basket',
  'vegetable',
  'fruit',
  'egg',
  'meat',
  'fish',
  'dried',
  'hide',
  'scrapedHide',
  'outfit',
] as const;

export type StockPiece = (typeof STOCK_PIECES)[number];

/** Une pièce posée, en mètres autour du centre de la réserve. */
export type StockPlace = { piece: StockPiece; x: number; y: number; z: number; yaw: number };

export type StockPileKind = 'wood_pile' | 'stone_pile' | 'water_jar' | 'food_cache' | 'hide_pile';

/** Rayon au sol d’une réserve pleine : on la contourne, et l’herbe n’y pousse pas. */
export const STOCK_PILE_RADIUS: Record<StockPileKind, number> = {
  wood_pile: 0.87,
  stone_pile: 0.75,
  water_jar: 0.6,
  food_cache: 0.75,
  hide_pile: 0.75,
};

export const WATER_PER_JAR = 2;
export const FOOD_PER_BASKET = 10;

const LOG_WIDTH = 0.2;
const LOG_RISE = 0.172;
const STONE_SPACING = { x: 0.28, z: 0.35, y: 0.195 };
const JAR_SPACING = 0.4;
const BASKET_SPACING = 0.6;
const HIDE_SPACING = 0.54;
const HIDE_RISE = 0.08;
const HIDES_PER_STACK = 10;
const HIDE_STACK_SPACING = 0.44;
/** Hauteur où repose un aliment dans son panier : les petits s’entassent jusqu’au bord. */
const REST_HEIGHT: Partial<Record<ResourceId, number>> = { vegetable: 0.09, fruit: 0.22, egg: 0.25, meat: 0.15, fish: 0.2, dried: 0.12 };

export function isStockPile(kind: string): kind is StockPileKind {
  return kind in STOCK_PILE_RADIUS;
}

/** Une bûche par bois, une pierre par pierre, une jarre pour deux d’eau, un aliment par unité de nourriture. */
export function stockLayout(kind: StockPileKind, stored: Partial<ResourceAmounts>): StockPlace[] {
  if (kind === 'wood_pile') return logPile(whole(stored.wood));
  if (kind === 'stone_pile') return stonePile(whole(stored.stone));
  if (kind === 'water_jar') return jars(Math.ceil(whole(stored.water) / WATER_PER_JAR));
  if (kind === 'hide_pile') return hidePiles(stored);
  return baskets(stored);
}

/** Un morceau de bois fendu pour trois bois du camp, jusqu’à une petite pile pleine. */
export const WOOD_PER_FIREWOOD = 3;
const FIREWOOD_LAYER = 4;
const FIREWOOD_LAYERS = 3;
const FIREWOOD = { width: 0.2, length: 0.4, rise: 0.105 };
/** Du milieu du feu au milieu de la pile : hors des flammes, dans la place que personne ne traverse. */
export const FIREWOOD_DISTANCE = 1.1;
export const FIREWOOD_RADIUS = 0.5;

/** La réserve du feu, derrière ses pierres : elle baisse avec le bois du camp. */
export function firewoodLayout(wood: number): StockPlace[] {
  const count = Math.min(FIREWOOD_LAYER * FIREWOOD_LAYERS, Math.ceil(whole(wood) / WOOD_PER_FIREWOOD));
  return Array.from({ length: count }, (_, index) => ({
    piece: 'firewood',
    x: ((Math.floor(index / 2) % 2) - 0.5) * FIREWOOD.length + (varied(index, 5) - 0.5) * 0.03,
    y: Math.floor(index / FIREWOOD_LAYER) * FIREWOOD.rise,
    z: -FIREWOOD_DISTANCE + ((index % 2) - 0.5) * FIREWOOD.width,
    yaw: Math.PI * (varied(index, 2) < 0.5 ? 0.5 : 1.5) + (varied(index, 9) - 0.5) * 0.12,
  }));
}

export const SITE_WOOD_RADIUS = 0.8;

/** Poutres à gauche, planches à droite. Le chantier prend la dernière d’abord. */
const SITE_WOOD: readonly StockPlace[] = [
  { piece: 'beam', x: -0.42, y: 0, z: 0, yaw: 0.04 },
  { piece: 'plank', x: 0.3, y: 0, z: 0.03, yaw: -0.03 },
  { piece: 'beam', x: -0.15, y: 0, z: 0.05, yaw: Math.PI - 0.02 },
  { piece: 'plank', x: 0.3, y: 0.1, z: -0.03, yaw: Math.PI + 0.06 },
  { piece: 'plank', x: 0.31, y: 0.2, z: 0.02, yaw: -0.08 },
  { piece: 'beam', x: -0.28, y: 0.215, z: 0, yaw: 0.03 },
];

/** Le bois posé sur un chantier, de moins en moins à mesure qu’il avance. */
export function siteLayout(progress: number): StockPlace[] {
  return SITE_WOOD.slice(0, Math.ceil(SITE_WOOD.length * (1 - Math.min(1, Math.max(0, progress))) - 1e-6));
}

/** Les murs de l’entrepôt, en mètres : la porte et ses marches regardent vers +z, les auvents couvrent les côtés. */
const WALL = { side: 1.22, back: -1.74, front: 1.52, steps: 0.5 };
/** Largeur abritée le long d’un mur. */
const LEAN_TO = 0.76;
const SIDE_LENGTH = WALL.front - WALL.back;
const LOG_ROWS = 8;
const LOG_LENGTH = 0.72;
const STONE_LEVELS = 7;
const WALL_BASKET = 0.57;

/**
 * Ce que garde un entrepôt, contre ses murs : le bois à gauche de la porte, la pierre à droite,
 * les paniers derrière et devant, puis le long de ce qui reste des deux côtés.
 */
export function warehouseLayout(stored: Partial<ResourceAmounts>): StockPlace[] {
  const logs = stackedLogs(whole(stored.wood));
  const stones = stackedStones(whole(stored.stone));
  const beside = WALL.side + WALL_BASKET / 2;
  const behind = WALL.back - WALL_BASKET / 2;
  const free = (side: number, used: number): Array<{ x: number; z: number }> =>
    Array.from({ length: Math.max(0, Math.floor((SIDE_LENGTH - used) / WALL_BASKET)) }, (_, slot) => ({
      x: side * beside,
      z: WALL.front - WALL_BASKET * (slot + 0.5),
    }));
  const spots = [
    ...[-1.5, -0.5, 0.5, 1.5].map((slot) => ({ x: slot * WALL_BASKET, z: behind })),
    ...[-1, 1].map((side) => ({ x: side * (WALL.steps + WALL_BASKET / 2 + 0.05), z: WALL.front + WALL_BASKET / 2 + 0.08 })),
    ...free(1, stones.used),
    ...free(-1, logs.used),
  ];
  return [...logs.places, ...stones.places, ...baskets(stored, spots)];
}

/** Des bûches couchées en travers du mur, un rang sur deux décalé, rangées depuis le fond. */
function stackedLogs(count: number): { places: StockPlace[]; used: number } {
  let base = Math.min(4, count);
  const room = (): number => LOG_ROWS * base - LOG_ROWS / 2;
  while (base > 3 && room() < count) base += 1;
  const places: StockPlace[] = [];
  for (let row = 0; places.length < count; row += 1) {
    const width = base - (row % 2);
    for (let slot = 0; slot < width && places.length < count; slot += 1) {
      places.push({
        piece: 'log',
        x: -(WALL.side + LOG_LENGTH / 2 + varied(slot, row) * (LEAN_TO - LOG_LENGTH)),
        y: row * LOG_RISE,
        z: WALL.back + LOG_WIDTH * (slot + 0.5 + (row % 2) / 2),
        yaw: Math.PI * (varied(row, slot) < 0.5 ? 0.5 : 1.5),
      });
    }
  }
  return { places, used: base * LOG_WIDTH };
}

/** Un muret de deux pierres d’épaisseur, monté depuis le fond. */
function stackedStones(count: number): { places: StockPlace[]; used: number } {
  const length = Math.min(Math.ceil(count / 2), Math.max(3, Math.ceil(count / (2 * STONE_LEVELS))));
  const places = Array.from({ length: count }, (_, index): StockPlace => {
    const slot = index % (2 * length);
    const level = Math.floor(index / (2 * length));
    return {
      piece: 'stone',
      x: WALL.side + STONE_SPACING.x * (0.6 + (slot % 2)),
      y: level * STONE_SPACING.y,
      z: WALL.back + STONE_SPACING.z * (Math.floor(slot / 2) + 0.5),
      yaw: (varied(slot, level) < 0.5 ? 0 : Math.PI) + (varied(level, slot) - 0.5) * 0.1,
    };
  });
  return { places, used: length * STONE_SPACING.z };
}

/** Ce qui est entamé se voit encore entier. */
function whole(amount = 0): number {
  return Math.ceil(amount - 1e-6);
}

/** Le plus petit tas en triangle qui contient tout, rempli par le bas. */
function logPile(count: number): StockPlace[] {
  let base = 0;
  while ((base * (base + 1)) / 2 < count) base += 1;
  const places: StockPlace[] = [];
  for (let row = 0; places.length < count; row += 1) {
    const width = base - row;
    for (let slot = 0; slot < width && places.length < count; slot += 1) {
      places.push({
        piece: 'log',
        x: (slot - (width - 1) / 2) * LOG_WIDTH,
        y: row * LOG_RISE,
        z: (varied(slot, row) - 0.5) * 0.08,
        yaw: varied(row, slot) < 0.5 ? 0 : Math.PI,
      });
    }
  }
  return places;
}

/** Des étages carrés, de plus en plus petits. */
function stonePile(count: number): StockPlace[] {
  let base = 0;
  for (let room = 0; room < count; room += base * base) base += 1;
  const places: StockPlace[] = [];
  for (let level = 0; places.length < count; level += 1) {
    const side = base - level;
    for (let slot = 0; slot < side * side && places.length < count; slot += 1) {
      const column = slot % side;
      const row = Math.floor(slot / side);
      places.push({
        piece: 'stone',
        x: (column - (side - 1) / 2) * STONE_SPACING.x,
        y: level * STONE_SPACING.y,
        z: (row - (side - 1) / 2) * STONE_SPACING.z,
        yaw: (varied(slot, level) < 0.5 ? 0 : Math.PI) + (varied(level, slot) - 0.5) * 0.16,
      });
    }
  }
  return places;
}

function jars(count: number): StockPlace[] {
  return ringSpots(count, JAR_SPACING).map(({ x, z }, index) => ({
    piece: 'jar',
    x,
    y: 0,
    z,
    yaw: varied(index, 3) * Math.PI * 2,
  }));
}

/** Une pile par étape, côte à côte : brutes, grattées, tenues. Une haute pile en ouvre une autre derrière. */
function hidePiles(stored: Partial<ResourceAmounts>): StockPlace[] {
  return HIDE_IDS.flatMap((piece, pile) =>
    Array.from({ length: whole(stored[piece]) }, (_, level) => ({
      piece,
      x: (pile - 1) * HIDE_SPACING,
      y: (level % HIDES_PER_STACK) * HIDE_RISE,
      z: (Math.floor(level / HIDES_PER_STACK) - 1) * HIDE_STACK_SPACING + (varied(level, pile) - 0.5) * 0.06,
      yaw: (varied(pile, level) - 0.5) * 0.5,
    }))
  );
}

/** Un aliment, un panier : chacun garde les siens, et un panier plein en ouvre un autre. */
function baskets(stored: Partial<ResourceAmounts>, places?: ReadonlyArray<{ x: number; z: number }>): StockPlace[] {
  const filled = FOOD_IDS.flatMap((food) => {
    const count = whole(stored[food]);
    return Array.from({ length: Math.ceil(count / FOOD_PER_BASKET) }, (_, index) => ({
      food,
      count: Math.min(FOOD_PER_BASKET, count - index * FOOD_PER_BASKET),
    }));
  });
  const spots = places ?? ringSpots(filled.length, BASKET_SPACING);
  return filled.slice(0, spots.length).flatMap(({ food, count }, index) => {
    const { x, z } = spots[index]!;
    const inside = Array.from({ length: count }, (_, slot): StockPlace => {
      const outer = slot < 6;
      const angle = (slot / (outer ? 6 : FOOD_PER_BASKET - 6)) * Math.PI * 2 + index;
      const radius = outer ? 0.15 : 0.06;
      return {
        piece: food as StockPiece,
        x: x + Math.cos(angle) * radius,
        y: REST_HEIGHT[food]! + (outer ? 0 : 0.05),
        z: z + Math.sin(angle) * radius,
        yaw: varied(slot, index) * Math.PI * 2,
      };
    });
    return [{ piece: 'basket', x, y: 0, z, yaw: varied(index, 7) * Math.PI * 2 }, ...inside];
  });
}

/** Serrés en rond : un au centre, puis six autour, puis douze. */
function ringSpots(count: number, spacing: number): Array<{ x: number; z: number }> {
  if (count === 2) return [{ x: -spacing / 2, z: 0 }, { x: spacing / 2, z: 0 }];
  return Array.from({ length: count }, (_, index) => {
    if (index === 0) return { x: 0, z: 0 };
    const ring = index <= 6 ? 1 : 2;
    const slot = ring === 1 ? index - 1 : index - 7;
    const angle = (slot / (ring * 6)) * Math.PI * 2 + 0.3;
    return { x: Math.cos(angle) * ring * spacing, z: Math.sin(angle) * ring * spacing };
  });
}

function varied(a: number, b: number): number {
  const value = Math.sin(a * 127.1 + b * 311.7 + 4.7) * 43758.5453;
  return value - Math.floor(value);
}
