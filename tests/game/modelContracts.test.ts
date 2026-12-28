import { afterEach, describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { AGE_CLASS_DEFS } from '../../src/game/model/inhabitants';
import { createCampStructures } from '../../src/game/model/campPreset';
import { RESOURCE_DEFS } from '../../src/game/model/resources';
import {
  STRUCTURE_DEFS,
  isConstructibleArchetype,
  isHeatSourceArchetype,
  isHousingArchetype,
  isStorageArchetype,
  isWorkshopArchetype,
  registerStructureDef,
  resetStructureDefs,
} from '../../src/game/model/structures';

describe('game data model contracts', () => {
  afterEach(() => {
    resetStructureDefs();
  });

  it('exposes housing, heat source, workshop, storage, and constructible contracts through narrow type guards', () => {
    const hut = STRUCTURE_DEFS.hut!;
    const fire = STRUCTURE_DEFS.campfire!;
    const dryer = STRUCTURE_DEFS.dryer!;
    const woodPile = STRUCTURE_DEFS.wood_pile!;

    expect(isHousingArchetype(hut)).toBe(true);
    expect(isConstructibleArchetype(hut)).toBe(true);
    expect(isHeatSourceArchetype(hut)).toBe(false);
    expect(hut.housing?.capacity).toBe(BALANCE.hutPlaces);
    expect(hut.housing?.heatBonusC).toBe(BALANCE.hutWarmthC);

    expect(isHeatSourceArchetype(fire)).toBe(true);
    expect(fire.heatSource?.radiusM).toBe(BALANCE.fireWarmthRadiusM);
    expect(fire.heatSource?.heatNearC).toBe(BALANCE.fireWarmthNearC);
    expect(fire.heatSource?.heatFarC).toBe(BALANCE.fireWarmthFarC);
    expect(fire.heatSource?.fuelResource).toBe('wood');

    expect(isWorkshopArchetype(dryer)).toBe(true);
    expect(isConstructibleArchetype(dryer)).toBe(true);
    expect(dryer.workshop?.job).toBe('drying');
    expect(dryer.workshop?.requiresStanding).toBe(true);

    expect(isStorageArchetype(woodPile)).toBe(true);
    expect(woodPile.storage?.acceptedResources).toEqual(['wood']);
    expect(woodPile.storage?.capacity).toBe(45);
  });

  it('reads resource spoil, ration value, and age work yield from the static catalogue', () => {
    expect(RESOURCE_DEFS.fresh.spoilRatePerDay).toBe(BALANCE.freshSpoilRate);
    expect(RESOURCE_DEFS.fresh.rationValue).toBe(1);
    expect(RESOURCE_DEFS.dried.spoilRatePerDay).toBe(0);
    expect(RESOURCE_DEFS.wood.category).toBe('material');
    expect(AGE_CLASS_DEFS.adult.workYield).toBe(BALANCE.adultYield);
    expect(AGE_CLASS_DEFS.adolescent.workYield).toBe(BALANCE.adolescentYield);
    expect(AGE_CLASS_DEFS.child.canWork).toBe(false);
    expect(AGE_CLASS_DEFS.child.dailyRation).toBe(BALANCE.childRation);
  });

  it('registers a custom housing archetype without changing the catalogue API', () => {
    registerStructureDef({
      kind: 'longhouse',
      housing: { capacity: 5, heatBonusC: 14 },
      constructible: { cost: { wood: 20 }, buildPoints: 6, maxCount: 1, footprintRadius: 2 },
    });

    const def = STRUCTURE_DEFS.longhouse!;
    expect(isHousingArchetype(def)).toBe(true);
    expect(def.housing?.capacity).toBe(5);
    expect(def.housing?.heatBonusC).toBe(14);
  });

  it('creates the starting camp instances for huts, dryer plot, fire, posts, and storage piles', () => {
    const structures = createCampStructures();
    const ids = structures.map((structure) => structure.id);

    expect(ids).toEqual([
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
    expect(structures.find((structure) => structure.id === 'hut:0')?.state).toBe('standing');
    expect(structures.find((structure) => structure.id === 'hut:2')).toBeUndefined();
    expect(structures.find((structure) => structure.id === 'dryer')).toBeUndefined();
    expect(structures.find((structure) => structure.id === 'fire')?.lit).toBe(true);
    expect(structures.find((structure) => structure.id === 'storage:wood')?.stored?.wood).toBe(
      BALANCE.startWood
    );
    expect(structures.find((structure) => structure.id === 'storage:food')?.stored?.fresh).toBe(
      BALANCE.startFresh
    );
  });
});
