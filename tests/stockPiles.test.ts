import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STRUCTURE_DEFS } from '../src/game/model/structures';
import { createGame } from '../src/game/step';
import { parsePartsGlb } from '../src/mocup/blockout/hutGlb';
import {
  isStockPile,
  STOCK_PIECES,
  STOCK_PILE_RADIUS,
  stockLayout,
  type StockPileKind,
} from '../src/mocup/blockout/stockLayout';
import { bakeValley } from '../src/mocup/blockout/valleyHeight';
import { stockPoses } from '../src/mocup/scene/stockPiles';

const counted = (kind: StockPileKind, stored: Parameters<typeof stockLayout>[1], piece: string): number =>
  stockLayout(kind, stored).filter((place) => place.piece === piece).length;

describe('stock piles', () => {
  it('shows one log per wood, one stone per stone, a jar for two of water and nothing when empty', () => {
    expect(counted('wood_pile', { wood: 25 }, 'log')).toBe(25);
    expect(counted('wood_pile', { wood: 24.2 }, 'log')).toBe(25);
    expect(counted('stone_pile', { stone: 4 }, 'stone')).toBe(4);
    expect(counted('water_jar', { water: 8 }, 'jar')).toBe(4);
    expect(counted('water_jar', { water: 7 }, 'jar')).toBe(4);
    for (const kind of Object.keys(STOCK_PILE_RADIUS) as StockPileKind[]) expect(stockLayout(kind, {})).toEqual([]);
  });

  it('sorts food into baskets, one kind per basket, and opens another when one is full', () => {
    const stored = { vegetable: 12, meat: 3 };
    expect(counted('food_cache', stored, 'basket')).toBe(3);
    expect(counted('food_cache', stored, 'vegetable')).toBe(12);
    expect(counted('food_cache', stored, 'meat')).toBe(3);
    expect(counted('food_cache', stored, 'fruit')).toBe(0);
  });

  it('stacks each log on two logs and each stone level inside the one below', () => {
    const logs = stockLayout('wood_pile', { wood: 45 });
    for (const log of logs.filter(({ y }) => y > 0)) {
      const below = logs.filter(({ x, y }) => y < log.y && log.y - y < 0.2 && Math.abs(x - log.x) < 0.11);
      expect(below).toHaveLength(2);
    }
    const widths = new Map<number, number>();
    for (const { x, y } of stockLayout('stone_pile', { stone: 25 })) widths.set(y, Math.max(widths.get(y) ?? 0, x));
    const levels = [...widths].sort(([a], [b]) => a - b).map(([, width]) => width);
    expect(levels).toEqual([...levels].sort((a, b) => b - a));
  });

  it('keeps full reserves within the ground they reserve', () => {
    const full: Record<StockPileKind, Parameters<typeof stockLayout>[1]> = {
      wood_pile: { wood: 45 },
      stone_pile: { stone: 25 },
      water_jar: { water: 12 },
      food_cache: { vegetable: 10, fruit: 10, meat: 10, dried: 5 },
      hide_pile: { hide: 24, scrapedHide: 3, outfit: 3 },
    };
    for (const [kind, stored] of Object.entries(full) as Array<[StockPileKind, (typeof full)[StockPileKind]]>) {
      for (const { x, z } of stockLayout(kind, stored)) expect(Math.hypot(x, z)).toBeLessThanOrEqual(STOCK_PILE_RADIUS[kind]);
    }
  });

  it('gives every storage of the starting camp a pile, showing the starting resources', () => {
    const { structures } = createGame(1);
    const stores = structures.filter(({ kind }) => STRUCTURE_DEFS[kind]?.storage);
    expect(stores.every(({ kind }) => isStockPile(kind))).toBe(true);
    const poses = stockPoses(bakeValley(), structures);
    expect([...poses].map(([piece, { length }]) => [piece, length])).toEqual(
      expect.arrayContaining([['log', 25], ['vegetable', 20], ['basket', 2], ['stone', 4], ['jar', 4]])
    );
  });

  it('finds every piece in the model, standing on the ground at its real size', () => {
    const bytes = readFileSync('public/models/r8-s10-reserves.glb');
    const parts = parsePartsGlb(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
    expect(parts.map(({ name }) => name).sort()).toEqual([...STOCK_PIECES].sort());
    for (const { mesh, name } of parts) {
      expect(mesh.min[1], name).toBeCloseTo(0, 4);
      expect(mesh.max[1], name).toBeGreaterThan(0.04);
      expect(mesh.max[1], name).toBeLessThan(0.7);
    }
  });
});
