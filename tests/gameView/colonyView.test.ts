import { newOutfit } from '../../src/game/model/clothing';
import { describe, expect, it } from 'vitest';
import { seasonStart } from '../../src/game/clock';
import {
  assignJob,
  withConstructionSite,
  withStandingHuts,
  withStocks,
} from '../../src/game/colony';
import { startConstruction } from '../../src/game/construction';
import { setPlacementTerrain } from '../../src/game/systems/placement';
import { colonyView } from '../../src/gameView/colonyView';
import { createSettledColony } from '../support/settledCamp';
import { coldSnapOf } from '../../src/game/systems/lowFire';

describe('colony view mapping', () => {
  it('sends an assigned worker to the job post by day, and a housed inhabitant to their hut at night', () => {
    let colony = createSettledColony(1);
    colony = assignJob(colony, 'gathering', 1);
    const day = colonyView({ ...colony, hour: 10 });
    const worker = day.people.find((person) => person.job === 'gathering');
    expect(worker?.intent.kind).toBe('node');
    expect(worker?.visible).toBe(true);
    expect(worker?.activity).toBe('gathering');

    const night = colonyView({ ...colony, hour: 21 });
    expect(night.people[0]?.intent).toEqual({ kind: 'hut', hutIndex: 0 });
    expect(night.people[0]?.hutSlot).toBe(0);
    expect(night.people[1]?.hutSlot).toBe(1);
    expect(night.people[3]?.intent).toEqual({ kind: 'hut', hutIndex: 1 });
    expect(night.people[3]?.hutSlot).toBe(0);
    expect(night.people.every((person) => person.activity === 'sleep')).toBe(true);
  });

  it('sends an unhoused inhabitant to the fire at night', () => {
    const colony = createSettledColony(1);
    const night = colonyView({
      ...withStandingHuts(colony, 1),
      hour: 21,
    });
    expect(night.people[0]?.intent.kind).toBe('hut');
    expect(night.people[3]?.intent.kind).toBe('fire');
    expect(night.people[3]?.visible).toBe(true);
  });

  it('marks an idle day inhabitant as idle, and a dead inhabitant as hidden', () => {
    const colony = createSettledColony(1);
    const day = colonyView({ ...colony, hour: 10 });
    expect(day.people[0]?.activity).toBe('idle');
    expect(day.people[0]?.intent.kind).toBe('wander');
    expect(day.people[0]?.health).toBe(colony.people[0]?.health);

    const dead = colonyView({
      ...colony,
      people: colony.people.map((person, index) =>
        index === 0 ? { ...person, alive: false, health: 0 } : person
      ),
    });
    expect(dead.people[0]?.visible).toBe(false);
    expect(dead.people[0]?.activity).toBe('hidden');
  });

  it('shows a rising site, and hides a dead inhabitant', () => {
    const colony = createSettledColony(1);
    const building = colonyView(withConstructionSite(colony, 'hut', 2));
    expect(building.site?.progress).toBe(0.5);
    expect(building.hutCount).toBe(2);

    setPlacementTerrain({
      heightAt: () => 1,
      riverDistance: () => 20,
      onCampBank: () => true,
    });
    let twoSites = withStocks(createSettledColony(1), { wood: 45, stone: 0, vegetable: 20, dried: 0 });
    twoSites = startConstruction(twoSites, 'hut', { x: -7.5, z: -8.5, yaw: 0 });
    twoSites = startConstruction(twoSites, 'hut', { x: -9.2, z: 8.4, yaw: 0 });
    const queued = colonyView(twoSites);
    expect(queued.sites).toHaveLength(2);
    expect(queued.sites.map((site) => `${site.x},${site.z}`)).toEqual(['-7.5,-8.5', '-9.2,8.4']);
    expect(queued.sites.map((site) => site.id)).toEqual(['hut:2', 'hut:3']);
    expect(queued.site?.x).toBe(-7.5);

    const dead = colonyView({
      ...colony,
      people: colony.people.map((person, index) =>
        index === 0 ? { ...person, alive: false, health: 0 } : person
      ),
    });
    expect(dead.people[0]?.visible).toBe(false);
  });

  it('follows the season for weather, and covers the cold snap with snow', () => {
    const colony = createSettledColony(1);
    expect(colonyView({ ...colony, day: 2 }).weather).toBe('clear');
    expect(colonyView({ ...colony, day: 5 }).weather).toBe('fog');
    expect(colonyView({ ...colony, day: 7 }).weather).toBe('rain');
    expect(colonyView({ ...colony, day: 8 }).weather).toBe('clear');
    expect(colonyView({ ...colony, day: 15 }).weather).toBe('fog');
    expect(colonyView({ ...colony, day: 25 }).weather).toBe('clear');
    expect(colonyView({ ...colony, day: 18 }).weather).toBe('snow');
    expect(
      colonyView({
        ...colony,
        day: coldSnapOf(colony).startDay,
        events: { ...colony.events, coldSnap: { ...coldSnapOf(colony), announced: true, choice: 'hold' } },
      }).weather
    ).toBe('snow');
  });

  it('dresses in light hides in late summer, in warm ones the rest of the year, and only those who own some', () => {
    const colony = createSettledColony(1);
    const [first, ...others] = colony.people;
    const people = [{ ...first!, outfit: newOutfit() }, ...others.map((person) => ({ ...person, outfit: null }))];
    const dressOn = (day: number) => colonyView({ ...colony, people, day }).people.map(({ dress }) => dress);
    expect(dressOn(1)[0]).toBe('summer');
    for (const season of ['autumn', 'winter'] as const) expect(dressOn(seasonStart(1, season)!)[0]).toBe('winter');
    expect(dressOn(seasonStart(2, 'spring')!)[0]).toBe('winter');
    expect(dressOn(seasonStart(2, 'lateSummer')!)[0]).toBe('summer');
    expect(dressOn(1).slice(1).every((dress) => dress === 'everyday')).toBe(true);
  });

  it('leaves newcomers their travel load on the day they arrive, until they work, sleep or change clothes', () => {
    const colony = createSettledColony(1);
    const newcomer = { ...colony.people[0]!, arrivedOn: 5, job: null, outfit: null };
    const loadedWith = (change: Partial<(typeof colony.people)[number]>, day = 5, hour = 12) =>
      colonyView({ ...colony, day, hour, people: [{ ...newcomer, ...change }] }).people[0]!.loaded;
    expect(loadedWith({})).toBe(true);
    expect(loadedWith({}, 6)).toBe(false);
    expect(loadedWith({}, 5, 23)).toBe(false);
    expect(loadedWith({ job: 'wood' })).toBe(false);
    expect(loadedWith({ outfit: newOutfit() })).toBe(false);
    expect(loadedWith({ arrivedOn: undefined })).toBe(false);
  });
});
