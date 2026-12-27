import { describe, expect, it } from 'vitest';
import { assignJob, createColony } from '../../src/game/colony';
import { colonyView } from '../../src/gameView/colonyView';

describe('colony view mapping', () => {
  it('sends an assigned worker to the job post by day, and everyone back to the fire at night', () => {
    let colony = createColony(1);
    colony = assignJob(colony, 'gathering', 1);
    const day = colonyView({ ...colony, hour: 10 });
    const worker = day.people.find((person) => person.job === 'gathering');
    expect(worker?.intent.kind).toBe('post');
    expect(worker?.visible).toBe(true);

    const night = colonyView({ ...colony, hour: 21 });
    expect(night.people.every((person) => person.intent.kind === 'fire')).toBe(true);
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
