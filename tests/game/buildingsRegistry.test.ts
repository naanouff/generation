import { afterEach, describe, expect, it } from 'vitest';
import {
  activeConstructionSite,
  createColony,
  stocksOf,
  withDryerBuilt,
  withStandingHuts,
} from '../../src/game/colony';
import {
  BUILDING_DEFS,
  canStartConstruction,
  registerBuildingDef,
  resetBuildingDefs,
  startConstruction,
} from '../../src/game/systems/buildings';
import { resolveModifiers } from '../../src/game/kernel/modifiers';
import { setPlacementTerrain } from '../../src/game/systems/placement';

describe('building registry', () => {
  afterEach(() => {
    resetBuildingDefs();
  });

  it('lists hut and dryer costs, points, and limits from the registry', () => {
    expect(BUILDING_DEFS.hut.wood).toBe(15);
    expect(BUILDING_DEFS.hut.points).toBe(4);
    expect(BUILDING_DEFS.hut.housingPlaces).toBe(3);
    expect(BUILDING_DEFS.dryer.wood).toBe(10);
    expect(BUILDING_DEFS.dryer.points).toBe(3);
    expect(BUILDING_DEFS.dryer.unlocksJobs).toEqual(['drying']);
  });

  it('registers a custom BuildingDef that exposes wood cost, build points, max count, and unlocked jobs without changing the construction runner', () => {
    registerBuildingDef({
      kind: 'workshop',
      wood: 8,
      points: 2,
      maxCount: 1,
      housingPlaces: 0,
      unlocksJobs: [],
    });

    setPlacementTerrain({
      heightAt: () => 1,
      riverDistance: () => 20,
      onCampBank: () => true,
    });
    const colony = createColony(1);
    expect(canStartConstruction(colony, 'workshop')).toBe(true);

    const started = startConstruction(colony, 'workshop', { x: -7.5, z: -8.5, yaw: 0 });
    expect(activeConstructionSite(started)?.kind).toBe('workshop');
    expect(activeConstructionSite(started)?.required).toBe(2);
    expect(stocksOf(started).wood).toBe(stocksOf(colony).wood - 8);
  });

  it('unlocks drying and adds housing places through modifiers when buildings stand', () => {
    const colony = createColony(1);
    expect(resolveModifiers(colony).unlockedJobs.has('drying')).toBe(false);

    const withDryer = resolveModifiers(withStandingHuts(withDryerBuilt(colony), 3));
    expect(withDryer.unlockedJobs.has('drying')).toBe(true);
    expect(withDryer.housingPlaces).toBe(9);
  });
});
