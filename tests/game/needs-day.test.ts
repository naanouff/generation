import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { GAME_DAY_SECONDS } from '../../src/game/clock';
import { assignJob, fireLitOf, homeAssignmentOf, standingHousing, stocksOf, type Colony, withFireLit, withStocks } from '../../src/game/colony';
import { resolveDay, tickGame } from '../../src/game/step';
import { structureDef } from '../../src/game/model/structures';
import { createSettledGame } from '../support/settledCamp';

describe('inhabitant stats after a day', () => {
  it('raises hunger when the colony ends the day without rations', () => {
    const game = withStocks(createSettledGame(4), { vegetable: 0, dried: 0, wood: 25 });

    const next = resolveDay(game);

    expect(next.people.every((person) => person.hunger === BALANCE.hungerWhenStarving)).toBe(true);
  });

  it('raises cold in autumn when the fire has no wood', () => {
    const game = {
      ...withFireLit(withStocks(assignJob(createSettledGame(4), 'gathering', 1), { vegetable: 20, dried: 0, wood: 0 }), false),
      day: 6,
    };

    const next = tickGame(game, GAME_DAY_SECONDS / 2);

    expect(next.people.find((person) => person.job === 'gathering')!.cold).toBeGreaterThan(0);
  });

  it('raises hunger during the day even when rations remain in stock', () => {
    const game = createSettledGame(4);
    expect(stocksOf(game).vegetable).toBeGreaterThan(0);

    const next = tickGame(game, GAME_DAY_SECONDS / 2);

    expect(next.day).toBe(1);
    expect(next.people.every((person) => person.hunger > 0)).toBe(true);
  });

  it('drops hunger after the day-end meal when the colony is fed', () => {
    const hoursToMidnight = 24 - BALANCE.startHour;
    const secondsToMidnight = GAME_DAY_SECONDS * (hoursToMidnight / 24);
    let game = tickGame(createSettledGame(4), secondsToMidnight - 0.05);
    const beforeMeal = game.people[0]!.hunger;

    expect(game.day).toBe(1);
    expect(beforeMeal).toBeGreaterThan(10);

    game = tickGame(game, 0.1);

    expect(game.day).toBe(2);
    expect(game.people.every((person) => person.hunger < beforeMeal)).toBe(true);
  });

  it('raises cold faster on a winter day than on a late-summer day', () => {
    const summer = tickGame(
      { ...assignJob(createSettledGame(4), 'gathering', 1), day: 2, hour: 7 },
      GAME_DAY_SECONDS / 2
    );
    const winter = tickGame(
      { ...assignJob(createSettledGame(4), 'gathering', 1), day: 18, hour: 7 },
      GAME_DAY_SECONDS / 2
    );

    expect(winter.people[0]!.cold).toBeGreaterThan(summer.people[0]!.cold);
  });

  it('drops cold at night by the fire when everyone is housed', () => {
    let game = {
      ...assignJob(createSettledGame(4), 'gathering', 1),
      day: 18,
      hour: 21,
      people: assignJob(createSettledGame(4), 'gathering', 1).people.map((person) => ({
        ...person,
        cold: 40,
      })),
    };
    const beforeNight = game.people[0]!.cold;

    game = tickGame(game, GAME_DAY_SECONDS / 4);

    expect(fireLitOf(game)).toBe(true);
    expect(game.people.every((person) => person.cold < beforeNight)).toBe(true);
  });

  it('drops health when felt temperature stays above 37', () => {
    const autumn = { ...createSettledGame(4), day: 7 };
    const fire = autumn.structures.find(({ kind }) => kind === 'campfire')!;
    const fires = [1, 2].map((serial) => ({ ...fire, id: `campfire:${serial}` }));
    const mild = tickGame(autumn, GAME_DAY_SECONDS / 2);
    const hot = tickGame({ ...autumn, structures: [...autumn.structures, ...fires] }, GAME_DAY_SECONDS / 2);

    expect(hot.people[0]!.health).toBeLessThan(mild.people[0]!.health);
  });

  it('drops health during the day as hunger rises', () => {
    const game = createSettledGame(4);
    expect(game.people.every((person) => person.health === 100)).toBe(true);

    const next = tickGame(game, GAME_DAY_SECONDS / 2);

    expect(next.people.every((person) => person.health < 100)).toBe(true);
  });

  it('recovers health after the day-end meal when hunger and cold stay low', () => {
    const hoursToMidnight = 24 - BALANCE.startHour;
    const secondsToMidnight = GAME_DAY_SECONDS * (hoursToMidnight / 24);
    let game = tickGame(createSettledGame(4), secondsToMidnight - 0.05);
    const beforeRest = game.people[0]!.health;

    expect(game.day).toBe(1);
    expect(beforeRest).toBeLessThan(100);

    game = tickGame(game, 0.1);

    expect(game.day).toBe(2);
    expect(game.people.every((person) => person.health > beforeRest)).toBe(true);
  });

  it('gives the same day with a hundred inhabitants, with and without the shared context', () => {
    const base = createSettledGame(4);
    const people = Array.from({ length: 100 }, (_, index) => {
      const model = base.people[index % base.people.length]!;
      return { ...model, id: `habitant-${index}`, alive: index % 9 !== 0 };
    });
    const huts = [1, 2, 3].map((index) => ({ id: `hut:extra-${index}`, kind: 'hut', position: { x: 20 + index, z: 20 }, yaw: 0, state: 'standing' as const }));
    const crowd = { ...base, people, structures: [...base.structures, ...huts] };

    // La place de chacun, cherchée une à une comme avant la table.
    const homes = standingHousing(crowd);
    const places = homes.map((home) => structureDef(home.kind)!.housing!.capacity);
    for (const person of people) {
      const index = person.alive ? places.findIndex((left) => left > 0) : -1;
      expect(homeAssignmentOf(crowd, person.id)).toBe(homes[index] ?? null);
      if (index >= 0) places[index]! -= 1;
    }

    // Une copie ne partage rien avec l’original : tout s’y recalcule.
    const play = (fresh: boolean) => {
      let colony: Colony = crowd;
      for (let step = 0; step < 40; step += 1) colony = tickGame(fresh ? structuredClone(colony) : colony, GAME_DAY_SECONDS / 30);
      return colony;
    };
    expect(play(false)).toEqual(play(true));
  });
});
