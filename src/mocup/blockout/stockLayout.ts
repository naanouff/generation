import { FOOD_IDS, HIDE_IDS, type ResourceAmounts, type ResourceId } from '../../game/model/resources';

/** Les pièces du modèle des réserves. Chaque aliment porte le nom de sa ressource. */
export const STOCK_PIECES = [
  'log',
  'stone',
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
function baskets(stored: Partial<ResourceAmounts>): StockPlace[] {
  const filled = FOOD_IDS.flatMap((food) => {
    const count = whole(stored[food]);
    return Array.from({ length: Math.ceil(count / FOOD_PER_BASKET) }, (_, index) => ({
      food,
      count: Math.min(FOOD_PER_BASKET, count - index * FOOD_PER_BASKET),
    }));
  });
  const spots = ringSpots(filled.length, BASKET_SPACING);
  return filled.flatMap(({ food, count }, index) => {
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
