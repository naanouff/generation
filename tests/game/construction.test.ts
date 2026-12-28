import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { GAME_DAY_SECONDS } from '../../src/game/clock';
import {
  activeConstructionSite,
  assignJob,
  standingCount,
  stocksOf,
  structureById,
  withStocks,
} from '../../src/game/colony';
import { advanceConstruction, cancelConstruction, startConstruction } from '../../src/game/construction';
import { applyCommand, tickGame } from '../../src/game/step';
import { resolveModifiers } from '../../src/game/kernel/modifiers';
import { setPlacementTerrain } from '../../src/game/systems/placement';
import { createSettledColony, createSettledGame } from '../support/settledCamp';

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
    const colony = createSettledColony(1);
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
    let colony = startConstruction(createSettledColony(1), 'hut', pose);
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
    let colony = startConstruction(createSettledColony(1), 'dryer', dryerPose);
    colony = assignJob(colony, 'building', 4);
    expect(resolveModifiers(colony).unlockedJobs.has('drying')).toBe(false);

    colony = advanceConstruction(colony);
    expect(colony.structures.find((structure) => structure.kind === 'dryer')?.state).toBe('standing');
    expect(resolveModifiers(colony).unlockedJobs.has('drying')).toBe(true);
  });

  it('raises the site during the work day, before the night report', () => {
    setPlacementTerrain(flatBank);
    let game = startConstruction(createSettledGame(1), 'hut', pose);
    game = assignJob(game, 'building', 2);
    game = tickGame(game, GAME_DAY_SECONDS * (6 / 24));
    expect(game.day).toBe(1);
    expect(game.hour).toBeGreaterThan(12);
    expect(activeConstructionSite(game)?.points).toBeGreaterThan(0);
    expect(standingCount(game, 'hut')).toBe(2);
  });

  it('cancels an open hut site, refunds reserved wood, and leaves standing huts untouched', () => {
    setPlacementTerrain(flatBank);
    const started = startConstruction(createSettledColony(1), 'hut', pose);
    const site = started.structures.find((structure) => structure.kind === 'hut' && structure.state === 'site');
    expect(site).toBeDefined();
    expect(stocksOf(started).wood).toBe(10);

    const cancelled = cancelConstruction(started, site!.id);
    expect(cancelled.structures.some((structure) => structure.state === 'site')).toBe(false);
    expect(standingCount(cancelled, 'hut')).toBe(2);
    expect(stocksOf(cancelled).wood).toBe(25);
    expect(cancelled.structures.filter((structure) => structure.id === 'hut:0' || structure.id === 'hut:1')).toHaveLength(2);
  });

  it('cancels a warehouse site and refunds both wood and stone', () => {
    setPlacementTerrain(flatBank);
    let colony = withStocks(createSettledColony(1), { wood: 25, stone: 8, vegetable: 20, dried: 0 });
    colony = startConstruction(colony, 'warehouse', { x: -6.5, z: -9, yaw: 0 });
    expect(stocksOf(colony).wood).toBe(7);
    expect(stocksOf(colony).stone).toBe(0);

    colony = cancelConstruction(colony);
    expect(colony.structures.some((structure) => structure.kind === 'warehouse')).toBe(false);
    expect(stocksOf(colony).wood).toBe(25);
    expect(stocksOf(colony).stone).toBe(8);
  });

  it('assigns a collision-free hut id after a later site is cancelled and another hut is started', () => {
    setPlacementTerrain(flatBank);
    let colony = withStocks(createSettledColony(1), { wood: 45, stone: 0, vegetable: 20, dried: 0 });
    colony = startConstruction(colony, 'hut', pose);
    colony = assignJob(colony, 'building', 2);
    colony = advanceConstruction(colony);
    colony = advanceConstruction(colony);
    expect(standingCount(colony, 'hut')).toBe(3);
    const firstNew = colony.structures.find(
      (structure) => structure.kind === 'hut' && structure.id !== 'hut:0' && structure.id !== 'hut:1'
    );
    expect(firstNew?.id).toBe('hut:2');

    colony = startConstruction(colony, 'hut', dryerPose);
    colony = startConstruction(colony, 'hut', { x: 6.8, z: -10.4, yaw: 0 });
    const ids = colony.structures.filter((structure) => structure.kind === 'hut' && structure.state === 'site').map((structure) => structure.id);
    expect(ids).toEqual(['hut:3', 'hut:4']);

    colony = cancelConstruction(colony, 'hut:3');
    colony = startConstruction(colony, 'hut', { x: -12.4, z: -5.6, yaw: 0 });
    const nextIds = colony.structures.map((structure) => structure.id);
    expect(new Set(nextIds).size).toBe(nextIds.length);
    expect(colony.structures.some((structure) => structure.id === 'hut:5' && structure.state === 'site')).toBe(true);
  });

  it('advances the oldest open site while a second paid site stays waiting', () => {
    setPlacementTerrain(flatBank);
    let colony = withStocks(createSettledColony(1), { wood: 45, stone: 0, vegetable: 20, dried: 0 });
    colony = startConstruction(colony, 'hut', pose);
    colony = startConstruction(colony, 'hut', dryerPose);
    colony = assignJob(colony, 'building', 2);
    colony = advanceConstruction(colony);

    const sites = colony.structures.filter((structure) => structure.state === 'site');
    expect(sites).toHaveLength(2);
    expect(sites[0]?.buildPoints).toBe(2);
    expect(sites[1]?.buildPoints).toBe(0);
  });

  it('never reuses a cancelled hut id when the same kind is started again', () => {
    setPlacementTerrain(flatBank);
    let colony = withStocks(createSettledColony(1), { wood: 45, stone: 0, vegetable: 20, dried: 0 });
    colony = startConstruction(colony, 'hut', pose);
    const firstId = colony.structures.find((structure) => structure.state === 'site')?.id;
    expect(firstId).toBe('hut:2');

    colony = cancelConstruction(colony, firstId);
    colony = startConstruction(colony, 'hut', dryerPose);
    const nextId = colony.structures.find((structure) => structure.state === 'site')?.id;

    expect(nextId).not.toBe(firstId);
    expect(nextId).toBe('hut:3');
  });

  it('applies cancelSite through the command dispatcher', () => {
    setPlacementTerrain(flatBank);
    const started = applyCommand(createSettledGame(1), { type: 'build', kind: 'hut', ...pose });
    const siteId = started.structures.find((structure) => structure.state === 'site')?.id;
    const cancelled = applyCommand(started, { type: 'cancelSite', siteId });
    expect(cancelled.structures.some((structure) => structure.state === 'site')).toBe(false);
    expect(stocksOf(cancelled).wood).toBe(25);
  });
});
