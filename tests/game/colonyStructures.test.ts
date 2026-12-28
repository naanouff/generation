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

describe('colony structures and stocks', () => {
  afterEach(() => {
    resetStructureDefs();
  });

  it('creates standing huts, buildable plots, campfire, job posts, and storage piles with single-source stocks', () => {
    const colony = createColony(3);

    expect(colony.structures.map((structure) => structure.id)).toEqual([
      'hut:0',
      'hut:1',
      'fire',
      'post:gathering',
      'post:hunting',
      'post:wood',
      'post:stone',
      'post:drying',
      'post:building',
      'storage:wood',
      'storage:food',
      'storage:stone',
    ]);
    expect(standingCount(colony, 'hut')).toBe(BALANCE.startHuts);
    expect(standingStructures(colony, 'hut').map((structure) => structure.id)).toEqual(['hut:0', 'hut:1']);
    expect(colony.structures.find((structure) => structure.id === 'hut:2')).toBeUndefined();
    expect(colony.structures.find((structure) => structure.id === 'dryer')).toBeUndefined();
    expect(colony.structures.find((structure) => structure.id === 'fire')?.lit).toBe(true);
    expect(stocksOf(colony)).toEqual({
      fresh: BALANCE.startFresh,
      dried: BALANCE.startDried,
      wood: BALANCE.startWood,
      stone: BALANCE.startStone,
    });
  });

  it('adds and takes stocks only through compatible storage instances', () => {
    let colony = createColony(1);
    colony = addStock(colony, 'fresh', 5);
    colony = takeStock(colony, 'wood', 4);

    expect(stocksOf(colony).fresh).toBe(BALANCE.startFresh + 5);
    expect(stocksOf(colony).wood).toBe(BALANCE.startWood - 4);
    expect(colony.structures.find((structure) => structure.id === 'storage:food')?.stored?.fresh).toBe(
      BALANCE.startFresh + 5
    );
    expect(colony.structures.find((structure) => structure.id === 'storage:wood')?.stored?.wood).toBe(
      BALANCE.startWood - 4
    );
  });

  it('caps the starting wood pile and respects a storage capacity when one is registered', () => {
    let colony = createColony(1);
    colony = addStock(colony, 'wood', 40);
    expect(stocksOf(colony).wood).toBe(45);

    registerStructureDef({
      kind: 'wood_pile',
      storage: { acceptedResources: ['wood'], capacity: 30, spoilFactor: 1 },
    });
    colony = createColony(1);
    colony = addStock(colony, 'wood', 20);
    expect(stocksOf(colony).wood).toBe(30);
  });
});
