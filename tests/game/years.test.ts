import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { FIRST_SPRING_DAY, seasonForDay, seasonSpan, seasonStart, yearOf } from '../../src/game/clock';
import { createColony, stocksOf, withStocks, type Colony } from '../../src/game/colony';
import { resolveModifiers } from '../../src/game/kernel/modifiers';
import { nodeIsHarvestable } from '../../src/game/model/resourceNodes';
import { applyCommand, createGame, tickGame, tickOutcome } from '../../src/game/step';
import { refreshSeasonalNodes } from '../../src/game/systems/harvesting';
import { gatheringYield } from '../../src/game/systems/production';
import { deathDay } from '../../src/game/systems/vegetation';
import { answerDilemma } from '../support/answerDilemma';
import { coldSnapOf } from '../../src/game/systems/lowFire';

const YEAR = 4 * BALANCE.seasonDays;

describe('calendar', () => {
  it('goes through four seasons of six days after the first spring', () => {
    const order = ['spring', 'lateSummer', 'autumn', 'winter'];
    for (let offset = 0; offset < 3 * YEAR; offset += 1) {
      const season = order[Math.floor((offset % YEAR) / 6)];
      expect(seasonForDay(FIRST_SPRING_DAY + offset), `day ${FIRST_SPRING_DAY + offset}`).toBe(season);
    }
  });

  it('counts a new year at each spring', () => {
    expect([1, 25, 26, 49, 50, 73, 74].map(yearOf)).toEqual([1, 1, 2, 2, 3, 3, 4]);
  });

  it('knows where each season starts, and that the first year had no spring', () => {
    expect(seasonSpan(18)).toEqual({ year: 1, season: 'winter', firstDay: 16, days: 10 });
    expect(seasonSpan(33)).toEqual({ year: 2, season: 'lateSummer', firstDay: 32, days: 6 });
    expect(seasonStart(1, 'spring')).toBeNull();
    for (const season of ['spring', 'lateSummer', 'autumn', 'winter'] as const) {
      const start = seasonStart(3, season)!;
      expect(seasonForDay(start)).toBe(season);
      expect(seasonForDay(start - 1)).not.toBe(season);
    }
  });
});

describe('years that go on', () => {
  it('does not end the game in spring', () => {
    expect(tickOutcome({ ...createColony(3), day: FIRST_SPRING_DAY }).outcome).toBe('playing');
  });

  it('feeds the camp again in spring', () => {
    expect(gatheringYield('spring')).toBe(2);
    const spring = refreshSeasonalNodes(createColony(1), 'spring');
    const ready = spring.resourceNodes.filter((node) => nodeIsHarvestable(node, 'spring')).map((node) => node.kind);
    expect(ready).toContain('nest');
    expect(ready).not.toContain('berry_bush');
  });

  it('brings berries, mushrooms and carrots back every year', () => {
    const fed = keepAlive(createGame(4), seasonStart(4, 'winter')!);
    for (const year of [2, 3]) {
      const summer = fed.get(seasonStart(year, 'lateSummer')! + 1)!;
      const autumn = fed.get(seasonStart(year, 'autumn')! + 1)!;
      const has = (colony: Colony, kind: string) =>
        colony.resourceNodes.some((node) => node.kind === kind && nodeIsHarvestable(node, seasonForDay(colony.day)));
      expect(has(summer, 'berry_bush'), `berries, year ${year}`).toBe(true);
      expect(has(summer, 'wild_carrot'), `carrots, year ${year}`).toBe(true);
      expect(has(autumn, 'mushroom_patch'), `mushrooms, year ${year}`).toBe(true);
    }
  });

  it('sends one cold snap each winter, on a day of its own, the same for the same seed', () => {
    const snaps = (seed: number): number[] => {
      const days = keepAlive(createGame(seed), seasonStart(5, 'spring')!);
      return [...days.values()].filter((colony) => resolveModifiers(colony).blockedJobs.has('hunting')).map((colony) => colony.day);
    };
    const first = snaps(4);
    expect(first).toEqual(snaps(4));
    expect(first.every((day) => seasonForDay(day) === 'winter')).toBe(true);
    expect([1, 2, 3, 4].map((year) => first.filter((day) => yearOf(day) === year).length)).toEqual([3, 3, 3, 3]);

    const during = (day: number): Colony => ({ ...createGame(4), day, events: { coldSnap: { startDay: day, announced: true, choice: 'hold' } } });
    expect(resolveModifiers(during(20)).outdoorTempOffsetC).toBe(-BALANCE.coldSnapDropC);
    expect(resolveModifiers(during(seasonStart(3, 'winter')!)).outdoorTempOffsetC).toBe(-BALANCE.laterColdSnapDropC);

    const offsets = new Set<number>();
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const day = snaps(seed).find((snap) => yearOf(snap) === 2)!;
      offsets.add(day - seasonStart(2, 'winter')!);
    }
    expect(offsets.size).toBeGreaterThan(1);
  });

  it('asks again at each cold snap', () => {
    const days = keepAlive(createGame(4), seasonStart(3, 'spring')!);
    const second = [...days.values()].find((colony) => yearOf(colony.day) === 2 && seasonForDay(colony.day) === 'winter');
    expect(coldSnapOf(second!).startDay).toBeGreaterThan(seasonStart(2, 'winter')!);
  });

  it('lets some old trees die in every year', () => {
    const ids = createColony(1).resourceNodes.filter((node) => node.kind.includes('tree')).map((node) => node.id);
    for (const year of [1, 2, 3, 4]) {
      const deaths = ids.map((id) => deathDay(1, id, BALANCE.treeDeathChance, year)).filter((day) => day !== null);
      expect(deaths.length, `year ${year}`).toBeGreaterThan(0);
      expect(deaths.length, `year ${year}`).toBeLessThan(ids.length / 3);
      expect(deaths.every((day) => yearOf(day) === year)).toBe(true);
    }
  });
});

/** Un camp nourri à la main, pour regarder passer les années. Rend l’état de chaque jour, à midi. */
function keepAlive(start: Colony, until: number): Map<number, Colony> {
  const days = new Map<number, Colony>();
  let game = start;
  while (game.day < until) {
    if (game.paused) {
      game = answerDilemma(game);
      game = applyCommand(game, { type: 'speed', speed: 1 });
    }
    if (stocksOf(game).water < 6) game = withStocks(game, { vegetable: 30, water: 12, wood: 40 });
    game = { ...game, people: game.people.map((person) => ({ ...person, health: 100, cold: 0 })) };
    game = tickGame(game, 0.5);
    if (game.hour >= 12 && !days.has(game.day)) days.set(game.day, game);
    if (game.outcome !== 'playing') throw new Error(`lost on day ${game.day}`);
  }
  return days;
}
