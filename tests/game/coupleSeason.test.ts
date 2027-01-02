import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FIRST_SPRING_DAY, firstDayOfYear, seasonForDay, seasonStart } from '../../src/game/clock';
import { standingCount, stocksOf, type Colony, type Job } from '../../src/game/colony';
import { applyCommand, createGame, tickGame } from '../../src/game/step';
import { canStartConstruction } from '../../src/game/systems/buildings';
import { placementTerrain, setPlacementTerrain } from '../../src/game/systems/placement';
import { answerDilemma } from '../support/answerDilemma';

const PLAN: Array<{ kind: string; x: number; z: number }> = [
  { kind: 'campfire', x: 0, z: 0 },
  { kind: 'hut', x: 5, z: -5 },
  { kind: 'well', x: -4, z: -5 },
];

describe('a season for two', () => {
  const realTerrain = placementTerrain();

  beforeEach(() => {
    setPlacementTerrain({ heightAt: () => 1, riverDistance: () => 20, onCampBank: () => true });
  });
  afterEach(() => setPlacementTerrain(realTerrain));

  it('loses the couple when nobody works', () => {
    const end = play(createGame(1), (game) => game);
    expect(end.outcome).toBe('lost');
    expect(end.day).toBeGreaterThan(5);
    expect(end.day).toBeLessThan(16);
  });

  it('survives the winter whatever the seed for a player who covers the basic needs', () => {
    for (const seed of [2, 5, 7, 8]) expect(play(createGame(seed), steer).outcome, `seed ${seed}`).toBe('playing');
  });

  it('reaches spring with a fire, a hut and a well for a player who covers the basic needs', () => {
    const end = play(createGame(1), steer);
    expect(end.outcome).toBe('playing');
    expect(end.day).toBe(FIRST_SPRING_DAY);
    for (const { kind } of PLAN) expect(standingCount(end, kind), kind).toBe(1);
  });

  it('lives through three years in a row with the same care', () => {
    const end = play(createGame(1), steer, firstDayOfYear(4));
    expect(end.outcome).toBe('playing');
    expect(end.day).toBe(firstDayOfYear(4));
  });

  it('loses the couple in a later year when the autumn is wasted', () => {
    const idle = (game: Colony): Colony =>
      game.people.reduce(
        (next, { job }) => (job ? applyCommand(next, { type: 'assign', job, delta: -1 }) : next),
        game
      );
    const wasted = (game: Colony): Colony => (game.day >= seasonStart(3, 'autumn')! ? idle(game) : steer(game));
    expect(play(createGame(1), wasted, firstDayOfYear(4)).outcome).toBe('lost');
  });
});

function play(start: Colony, decide: (game: Colony) => Colony, until = FIRST_SPRING_DAY): Colony {
  let game = start;
  let lastQuarter = -1;
  while (game.outcome === 'playing' && game.day < until) {
    if (game.paused) {
      game = answerDilemma(game);
      game = applyCommand(game, { type: 'speed', speed: 1 });
    }
    const quarter = Math.floor(game.day * 4 + game.hour / 6);
    if (quarter !== lastQuarter) game = decide(game);
    lastQuarter = quarter;
    game = tickGame(game, 0.25);
  }
  return game;
}

function steer(game: Colony): Colony {
  let next = game;
  for (const { kind, x, z } of PLAN) {
    if (next.structures.some((structure) => structure.kind === kind)) continue;
    if (canStartConstruction(next, kind)) next = applyCommand(next, { type: 'build', kind, x, z, yaw: 0 });
  }
  for (const person of game.people) {
    if (person.job) next = applyCommand(next, { type: 'assign', job: person.job, delta: -1 });
  }
  for (const job of urgentJobs(next).slice(0, 2)) next = applyCommand(next, { type: 'assign', job, delta: 1 });
  return next;
}

function urgentJobs(game: Colony): Job[] {
  const stocks = stocksOf(game);
  const winter = seasonForDay(game.day) === 'winter';
  const food = stocks.vegetable + stocks.dried;
  const jobs: Job[] = [];
  if (stocks.water < 4) jobs.push('water');
  if (game.structures.some((structure) => structure.state === 'site')) jobs.push('building');
  if (food < (winter ? 6 : 14)) jobs.push(winter ? 'hunting' : 'gathering');
  if (stocks.wood < 18) jobs.push('wood');
  if (standingCount(game, 'well') === 0 && stocks.stone < 12) jobs.push('stone');
  return [...jobs, 'wood', 'water'];
}
