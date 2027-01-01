import { afterEach, describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import {
  addStock,
  createColony,
  standingCount,
  standingStructures,
  stocksOf,
  takeStock,
} from '../../src/game/colony';
import { registerStructureDef, resetStructureDefs } from '../../src/game/model/structures';
import { createSettledColony } from '../support/settledCamp';

describe('colony structures and stocks', () => {
  afterEach(() => {
    resetStructureDefs();
  });

  it('creates job posts and storage piles with single-source stocks, and nothing built', () => {
    const colony = createColony(3);

    expect(colony.structures.map((structure) => structure.id)).toEqual([
      'post:gathering',
      'post:hunting',
      'post:fishing',
      'post:wood',
      'post:stone',
      'post:water',
      'post:drying',
      'post:scraping',
      'post:sewing',
      'post:care',
      'post:building',
      'storage:wood',
      'storage:food',
      'storage:stone',
      'storage:water',
      'storage:hides',
    ]);
    expect(standingCount(colony, 'hut')).toBe(0);
    expect(stocksOf(colony)).toEqual({
      hide: 0,
      scrapedHide: 0,
      outfit: 0,
      vegetable: BALANCE.startVegetables,
      dried: BALANCE.startDried,
      fish: 0,
      meat: 0,
      fruit: 0,
      egg: 0,
      wood: BALANCE.startWood,
      stone: BALANCE.startStone,
      water: BALANCE.startWater,
    });
  });

  it('adds and takes stocks only through compatible storage instances', () => {
    let colony = createSettledColony(1);
    colony = addStock(colony, 'vegetable', 5);
    colony = takeStock(colony, 'wood', 4);

    expect(stocksOf(colony).vegetable).toBe(BALANCE.startVegetables + 5);
    expect(stocksOf(colony).wood).toBe(BALANCE.startWood - 4);
    expect(colony.structures.find((structure) => structure.id === 'storage:food')?.stored?.vegetable).toBe(
      BALANCE.startVegetables + 5
    );
    expect(colony.structures.find((structure) => structure.id === 'storage:wood')?.stored?.wood).toBe(
      BALANCE.startWood - 4
    );
  });

  it('caps the starting wood pile and respects a storage capacity when one is registered', () => {
    let colony = createSettledColony(1);
    colony = addStock(colony, 'wood', 40);
    expect(stocksOf(colony).wood).toBe(45);

    registerStructureDef({
      kind: 'wood_pile',
      storage: { acceptedResources: ['wood'], capacity: 30, spoilFactor: 1 },
    });
    colony = createSettledColony(1);
    colony = addStock(colony, 'wood', 20);
    expect(stocksOf(colony).wood).toBe(30);
  });
});
