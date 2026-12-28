import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { GAME_DAY_SECONDS } from '../../src/game/clock';
import {
  activeConstructionSite,
  assignJob,
  createColony,
  standingCount,
  stocksOf,
  structureById,
} from '../../src/game/colony';
import { advanceConstruction, startConstruction } from '../../src/game/construction';
import { resolveModifiers } from '../../src/game/kernel/modifiers';
import { setPlacementTerrain } from '../../src/game/systems/placement';
import { createGame, tickGame } from '../../src/game/step';

const pose = { x: -7.5, z: -8.5, yaw: 0 };
const dryerPose = { x: -9.2, z: 8.4, yaw: 0 };
const flatBank = {
  heightAt: () => 1,
  riverDistance: () => 20,
  onCampBank: () => true,
};

describe('camp construction', () => {
  it('charges 15 wood and 4 build points for a hut, 10 wood and 3 points for a dryer, and reserves wood when the site opens', () => {
    expect(BALANCE.hutWood).toBe(15);
    expect(BALANCE.hutPoints).toBe(4);
    expect(BALANCE.dryerWood).toBe(10);
    expect(BALANCE.dryerPoints).toBe(3);

    setPlacementTerrain(flatBank);
    const colony = createColony(1);
    expect(stocksOf(colony).wood).toBe(25);
    expect(standingCount(colony, 'hut')).toBe(2);
    expect(structureById(colony, 'dryer')).toBeUndefined();

    const hutSite = startConstruction(colony, 'hut', pose);
    expect(stocksOf(hutSite).wood).toBe(10);
    expect(activeConstructionSite(hutSite)?.kind).toBe('hut');
    expect(activeConstructionSite(hutSite)?.points).toBe(0);
    expect(hutSite.structures.find((structure) => structure.kind === 'hut' && structure.state === 'site')?.position).toEqual({
      x: pose.x,
      z: pose.z,
    });

    const dryerSite = startConstruction(colony, 'dryer', dryerPose);
    expect(stocksOf(dryerSite).wood).toBe(15);
    expect(activeConstructionSite(dryerSite)?.kind).toBe('dryer');
    expect(dryerSite.structures.find((structure) => structure.kind === 'dryer')?.state).toBe('site');
  });

  it('raises the site with builder points, then places the hut', () => {
    setPlacementTerrain(flatBank);
    let colony = startConstruction(createColony(1), 'hut', pose);
    colony = assignJob(colony, 'building', 2);
    colony = advanceConstruction(colony);
    expect(activeConstructionSite(colony)?.points).toBe(2);
    expect(standingCount(colony, 'hut')).toBe(2);

    colony = advanceConstruction(colony);
    expect(standingCount(colony, 'hut')).toBe(3);
    expect(
      colony.structures.find(
        (structure) =>
          structure.kind === 'hut' &&
          structure.state === 'standing' &&
          structure.id !== 'hut:0' &&
          structure.id !== 'hut:1'
      )?.state
    ).toBe('standing');
    expect(activeConstructionSite(colony)).toBeNull();
  });

  it('unlocks the dryer workshop job only after the dryer plot stands', () => {
    setPlacementTerrain(flatBank);
    let colony = startConstruction(createColony(1), 'dryer', dryerPose);
    colony = assignJob(colony, 'building', 4);
    expect(resolveModifiers(colony).unlockedJobs.has('drying')).toBe(false);

    colony = advanceConstruction(colony);
    expect(colony.structures.find((structure) => structure.kind === 'dryer')?.state).toBe('standing');
    expect(resolveModifiers(colony).unlockedJobs.has('drying')).toBe(true);
  });

  it('raises the site during the work day, before the night report', () => {
    setPlacementTerrain(flatBank);
    let game = startConstruction(createGame(1), 'hut', pose);
    game = assignJob(game, 'building', 2);
    game = tickGame(game, GAME_DAY_SECONDS * (6 / 24));
    expect(game.day).toBe(1);
    expect(game.hour).toBeGreaterThan(12);
    expect(activeConstructionSite(game)?.points).toBeGreaterThan(0);
    expect(standingCount(game, 'hut')).toBe(2);
  });
});
