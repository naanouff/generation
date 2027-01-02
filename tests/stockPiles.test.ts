import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STRUCTURE_DEFS } from '../src/game/model/structures';
import { createGame } from '../src/game/step';
import { parsePartsGlb } from '../src/mocup/blockout/hutGlb';
import {
  firewoodLayout,
  isStockPile,
  siteLayout,
  STOCK_PIECES,
  STOCK_PILE_RADIUS,
  stockLayout,
  warehouseLayout,
  type StockPileKind,
} from '../src/mocup/blockout/stockLayout';
import { bakeValley } from '../src/mocup/blockout/valleyHeight';
import { BALANCE } from '../src/game/balance';
import { stockPoses, woodAtWorkSpots } from '../src/mocup/scene/stockPiles';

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

  it('lays what a warehouse keeps along its walls, whatever the mix, without mixing two piles', () => {
    const mixes = [
      { wood: 120 },
      { stone: 120 },
      { vegetable: 120 },
      { wood: 60, stone: 60 },
      { wood: 40, stone: 30, vegetable: 20, meat: 12, fish: 18 },
      { wood: 12, stone: 7, dried: 61, egg: 20, fruit: 20 },
      { wood: 1, stone: 1, vegetable: 1 },
      {},
    ];
    for (const mix of mixes) {
      const total = Object.values(mix).reduce((sum, amount) => sum + amount, 0);
      const places = warehouseLayout(mix);
      expect(places.filter(({ piece }) => piece !== 'basket')).toHaveLength(total);
      for (const { x, y, z } of places) {
        const outside = Math.abs(x) > 1.2 || z < -1.73 || z > 1.51;
        expect(outside, JSON.stringify({ mix, x, z })).toBe(true);
        expect(Math.hypot(x, z)).toBeLessThanOrEqual(STRUCTURE_DEFS.warehouse!.constructible!.footprintRadius);
        expect(y).toBeLessThan(1.4);
      }
      const half = { log: { x: 0.35, z: 0.1 }, stone: { x: 0.14, z: 0.17 }, basket: { x: 0.28, z: 0.28 } };
      const ground = places.flatMap((place) => {
        const size = half[place.piece as keyof typeof half];
        return size && place.y === 0 ? [{ ...place, size }] : [];
      });
      ground.forEach((one, index) => {
        for (const other of ground.slice(index + 1)) {
          const apart =
            Math.abs(one.x - other.x) > one.size.x + other.size.x - 0.03 ||
            Math.abs(one.z - other.z) > one.size.z + other.size.z - 0.03;
          expect(apart, JSON.stringify({ mix, one, other })).toBe(true);
        }
      });
    }
  });

  it('turns the stock with its warehouse, and adds it to the piles of the camp', () => {
    const { structures } = createGame(1);
    const warehouse = (yaw: number) => ({ id: 'w', kind: 'warehouse', position: { x: 9, z: 4 }, yaw, state: 'standing' as const, stored: { wood: BALANCE.warehouseCapacity } });
    const field = bakeValley();
    const logs = (yaw: number) => stockPoses(field, [...structures, warehouse(yaw)]).get('log')!;
    expect(logs(0)).toHaveLength(25 + BALANCE.warehouseCapacity);
    const straight = logs(0).at(-1)!;
    const turned = logs(Math.PI / 2).at(-1)!;
    expect(turned.x - 9).toBeCloseTo(straight.z - 4, 5);
    expect(turned.z - 4).toBeCloseTo(-(straight.x - 9), 5);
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

  it('keeps split wood by the fire, less and less as the camp runs out', () => {
    expect(firewoodLayout(0)).toEqual([]);
    expect(firewoodLayout(1)).toHaveLength(1);
    expect(firewoodLayout(25)).toHaveLength(9);
    expect(firewoodLayout(500)).toHaveLength(12);
    for (const { x, z } of firewoodLayout(500)) {
      expect(Math.hypot(x, z)).toBeGreaterThan(0.9);
      expect(Math.hypot(x, z)).toBeLessThan(1.3);
    }
    const { structures } = createGame(1);
    const fire = { id: 'f', kind: 'campfire', position: { x: 2, z: 1 }, state: 'standing' as const };
    const pieces = (list: typeof structures) => stockPoses(bakeValley(), list).get('firewood')?.length ?? 0;
    expect(pieces(structures)).toBe(0);
    expect(pieces([...structures, fire])).toBe(9);
    expect(pieces([...structures, { ...fire, state: 'site' }])).toBe(0);
    const turned = { ...fire, yaw: 1 };
    const [spot] = woodAtWorkSpots([turned]);
    for (const { x, z } of stockPoses(bakeValley(), [...structures, turned]).get('firewood')!) {
      expect(Math.hypot(x - spot!.x, z - spot!.z)).toBeLessThan(spot!.radius);
    }
  });

  it('lays beams and planks on a site that takes wood, and uses them as it goes up', () => {
    expect(siteLayout(0)).toHaveLength(6);
    expect(siteLayout(0.5)).toHaveLength(3);
    expect(siteLayout(1)).toEqual([]);
    const site = (kind: string, buildPoints: number) => ({ id: kind, kind, position: { x: 5, z: 1 }, state: 'site' as const, buildPoints });
    const poses = (kind: string, points = 0) => stockPoses(bakeValley(), [site(kind, points)]);
    expect(poses('hut').get('beam')).toHaveLength(3);
    expect(poses('hut').get('plank')).toHaveLength(3);
    expect(poses('hut', STRUCTURE_DEFS.hut!.constructible!.buildPoints).size).toBe(0);
    expect(poses('campfire').size).toBe(0);
    expect(poses('cleared_land').size).toBe(0);
    const [spot] = woodAtWorkSpots([site('hut', 0), site('cleared_land', 0)]);
    for (const { x, z } of [...poses('hut').values()].flat()) expect(Math.hypot(x - spot!.x, z - spot!.z)).toBeLessThan(spot!.radius);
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
