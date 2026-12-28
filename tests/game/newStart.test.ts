import { afterEach, describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import {
  assignJob,
  createColony,
  fireLitOf,
  standingCount,
  stocksOf,
  storageCapacityOf,
  withStocks,
  type Colony,
} from '../../src/game/colony';
import { RESOURCE_IDS } from '../../src/game/model/resources';
import { registerStructureDef, resetStructureDefs } from '../../src/game/model/structures';
import { applyCommand, createGame, resolveDay, tickGame } from '../../src/game/step';
import { burnFire } from '../../src/game/systems/production';

const SITE = { x: 5, z: 8, yaw: 0 };

describe('new start', () => {
  afterEach(() => resetStructureDefs());

  it('opens with a woman and a man, no hut and no fire', () => {
    const colony = createColony(3);
    expect(colony.people.map((person) => person.name)).toEqual(['Awa', 'Tor']);
    expect(colony.people.every((person) => person.age === 'adult')).toBe(true);
    expect(standingCount(colony, 'hut')).toBe(0);
    expect(standingCount(colony, 'campfire')).toBe(0);
    expect(fireLitOf(colony)).toBe(false);
  });

  it('can afford the fire first, paid in wood and stone, and lights it once built', () => {
    let game = createGame(3);
    const before = stocksOf(game);
    game = applyCommand(game, { type: 'build', kind: 'campfire', ...SITE });
    expect(stocksOf(game).wood).toBe(before.wood - BALANCE.fireWood);
    expect(stocksOf(game).stone).toBe(before.stone - BALANCE.fireStone);
    expect(BALANCE.fireStone).toBeGreaterThan(0);
    expect(fireLitOf(game)).toBe(false);

    game = applyCommand(assignJob(game, 'building', 1), { type: 'speed', speed: 1 });
    game = play(game, 1);
    expect(standingCount(game, 'campfire')).toBe(1);
    expect(fireLitOf(game)).toBe(true);
  });

  it('allows a single fire, even while the first one is still a site', () => {
    let game = withStocks(createGame(3), { wood: 45, stone: 25, water: 8, vegetable: 20 });
    game = applyCommand(game, { type: 'build', kind: 'campfire', ...SITE });
    game = applyCommand(game, { type: 'build', kind: 'campfire', x: -1, z: 9, yaw: 0 });
    expect(game.structures.filter((structure) => structure.kind === 'campfire')).toHaveLength(1);
  });

  it('burns no wood while there is no fire', () => {
    const colony = createColony(3);
    const burned = burnFire(colony, 1);
    expect(burned.fireLit).toBe(false);
    expect(stocksOf(burned.colony).wood).toBe(BALANCE.startWood);
  });

  it('drinks one ration of water a day, and grows thirsty without it', () => {
    const colony = createColony(3);
    const day = resolveDay(colony);
    expect(stocksOf(day).water).toBe(BALANCE.startWater - 2);
    expect(day.people[0]!.thirst).toBe(0);

    let dry: Colony = withStocks(colony, { vegetable: 30, wood: 40, water: 0 });
    dry = resolveDay(dry);
    expect(dry.people[0]!.thirst).toBe(BALANCE.thirstRise);
    for (let step = 0; step < 6; step += 1) dry = resolveDay(dry);
    expect(dry.people[0]!.health).toBeLessThan(100);
  });

  it('carries more water from a standing well than from the river, and stores more', () => {
    const colony = withStocks(createColony(3), { vegetable: 20, water: 0 });
    const river = stocksOf(resolveDay(assignJob(colony, 'water', 1))).water;
    const withWell: Colony = {
      ...colony,
      structures: [
        ...colony.structures,
        { id: 'well:0', kind: 'well', position: { x: 5, z: 8 }, yaw: 0, state: 'standing' },
      ],
    };
    const well = stocksOf(resolveDay(assignJob(withWell, 'water', 1))).water;
    expect(river).toBe(BALANCE.riverWater - 2);
    expect(well).toBe(BALANCE.wellWater - 2);
    expect(well).toBeGreaterThan(river);
    expect(storageCapacityOf(withWell, 'water')).toBeGreaterThan(storageCapacityOf(colony, 'water'));
  });

  it('runs the recipe of a workshop added to the catalogue without touching the day loop', () => {
    registerStructureDef({
      kind: 'kiln',
      workshop: {
        job: 'drying',
        workerSlots: null,
        requiresStanding: true,
        recipe: { inputs: { wood: 2 }, outputs: { stone: 1 } },
      },
    });
    const colony = createColony(3);
    const worked = resolveDay(
      assignJob(
        {
          ...colony,
          structures: [
            ...colony.structures,
            { id: 'kiln:0', kind: 'kiln', position: { x: 5, z: 8 }, yaw: 0, state: 'standing' },
          ],
        },
        'drying',
        1
      )
    );
    expect(stocksOf(worked).wood).toBe(BALANCE.startWood - 2);
    expect(stocksOf(worked).stone).toBe(BALANCE.startStone + 1);
    expect(RESOURCE_IDS).toContain('water');
  });
});

function play(game: Colony, days: number): Colony {
  let next = game;
  for (let step = 0; step < days * 240; step += 1) {
    next = applyCommand(next, { type: 'speed', speed: 1 });
    next = tickGame(next, 0.25);
  }
  return next;
}
