import { describe, expect, it } from 'vitest';
import { assignJob, createColony } from '../../src/game/colony';
import { colonyView } from '../../src/gameView/colonyView';

describe('colony view mapping', () => {
  it('sends an assigned worker to the job post by day, and a housed inhabitant to their hut at night', () => {
    let colony = createColony(1);
    colony = assignJob(colony, 'gathering', 1);
    const day = colonyView({ ...colony, hour: 10 });
    const worker = day.people.find((person) => person.job === 'gathering');
    expect(worker?.intent.kind).toBe('post');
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
    const colony = createColony(1);
    const night = colonyView({
      ...colony,
      hour: 21,
      hutCount: 1,
    });
    expect(night.people[0]?.intent.kind).toBe('hut');
    expect(night.people[3]?.intent.kind).toBe('fire');
    expect(night.people[3]?.visible).toBe(true);
  });

  it('marks an idle day inhabitant as idle, and a dead inhabitant as hidden', () => {
    const colony = createColony(1);
    const day = colonyView({ ...colony, hour: 10 });
    expect(day.people[0]?.activity).toBe('idle');
    expect(day.people[0]?.intent.kind).toBe('wander');

    const dead = colonyView({
      ...colony,
      people: colony.people.map((person, index) =>
        index === 0 ? { ...person, alive: false, health: 0 } : person
      ),
    });
    expect(dead.people[0]?.visible).toBe(false);
    expect(dead.people[0]?.activity).toBe('hidden');
  });

  it('scales wood and food piles with the stock, shows a rising site, and hides a dead inhabitant', () => {
    const colony = createColony(1);
    const empty = colonyView({
      ...colony,
      stocks: { fresh: 0, dried: 0, wood: 0 },
    });
    const full = colonyView({
      ...colony,
      stocks: { fresh: 40, dried: 10, wood: 50 },
    });
    expect(full.woodScale).toBeGreaterThan(empty.woodScale);
    expect(full.foodScale).toBeGreaterThan(empty.foodScale);

    const building = colonyView({
      ...colony,
      site: { kind: 'hut', points: 2, required: 4 },
    });
    expect(building.site?.progress).toBe(0.5);
    expect(building.hutCount).toBe(2);

    const dead = colonyView({
      ...colony,
      people: colony.people.map((person, index) =>
        index === 0 ? { ...person, alive: false, health: 0 } : person
      ),
    });
    expect(dead.people[0]?.visible).toBe(false);
  });

  it('follows the season for weather, and covers the cold snap with snow', () => {
    const colony = createColony(1);
    expect(colonyView({ ...colony, day: 2 }).weather).toBe('clear');
    expect(colonyView({ ...colony, day: 8 }).weather).toBe('rain');
    expect(colonyView({ ...colony, day: 18 }).weather).toBe('snow');
    expect(
      colonyView({
        ...colony,
        day: colony.coldSnap.startDay,
        coldSnap: { ...colony.coldSnap, announced: true, choice: 'hold' },
      }).weather
    ).toBe('snow');
  });
});
