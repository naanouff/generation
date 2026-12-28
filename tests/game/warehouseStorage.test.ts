import { describe, expect, it } from 'vitest';
import { addStock, createColony, stocksOf, withStocks } from '../../src/game/colony';
import { STRUCTURE_DEFS } from '../../src/game/model/structures';
import { startConstruction } from '../../src/game/systems/buildings';
import { setPlacementTerrain } from '../../src/game/systems/placement';
import { spoilFood } from '../../src/game/systems/production';

const flatBank = {
  heightAt: () => 1,
  riverDistance: () => 20,
  onCampBank: () => true,
};

describe('warehouse storage', () => {
  it('defines a warehouse cost of 18 wood and 8 stone, and unlocks pile caps once it stands', () => {
    expect(STRUCTURE_DEFS.warehouse?.constructible?.cost).toEqual({ wood: 18, stone: 8 });
    expect(STRUCTURE_DEFS.warehouse?.storage?.capacity).toBe(120);
    expect(STRUCTURE_DEFS.warehouse?.storage?.spoilFactor).toBe(0.35);
    expect(STRUCTURE_DEFS.wood_pile?.storage?.capacity).toBe(45);
    expect(STRUCTURE_DEFS.food_cache?.storage?.capacity).toBe(35);
    expect(STRUCTURE_DEFS.stone_pile?.storage?.capacity).toBe(25);

    setPlacementTerrain(flatBank);
    let colony = withStocks(createColony(1), { wood: 25, stone: 8, vegetable: 20, dried: 0 });
    colony = startConstruction(colony, 'warehouse', { x: -6.5, z: -9, yaw: 0 });
    expect(stocksOf(colony).wood).toBe(7);
    expect(stocksOf(colony).stone).toBe(0);

    colony = {
      ...colony,
      structures: colony.structures.map((structure) =>
        structure.kind === 'warehouse' ? { ...structure, state: 'standing', buildPoints: undefined } : structure
      ),
    };
    colony = addStock(colony, 'wood', 40);
    expect(stocksOf(colony).wood).toBe(47);
  });

  it('stores fresh food in the warehouse first and spoils it more slowly', () => {
    let colony = withStocks(createColony(1), { vegetable: 0, dried: 0, wood: 25, stone: 0 });
    colony = {
      ...colony,
      structures: [
        ...colony.structures,
        {
          id: 'warehouse:1',
          kind: 'warehouse',
          position: { x: 10, z: 9 },
          yaw: 0,
          state: 'standing',
          stored: { vegetable: 0, dried: 0, wood: 0, stone: 0 },
        },
      ],
    };
    colony = addStock(colony, 'vegetable', 10);
    expect(colony.structures.find((structure) => structure.id === 'warehouse:1')?.stored?.vegetable).toBe(10);
    expect(colony.structures.find((structure) => structure.id === 'storage:food')?.stored?.vegetable ?? 0).toBe(0);

    const spoiled = spoilFood(colony);
    expect(spoiled.structures.find((structure) => structure.id === 'warehouse:1')?.stored?.vegetable).toBeCloseTo(
      10 * (1 - 0.03 * 0.35),
      5
    );
  });
});
