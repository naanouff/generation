import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { assignJob, createColony, stocksOf, withStocks, type Colony } from '../../src/game/colony';
import type { DomainEvent } from '../../src/game/kernel/events';
import { resolveModifiers } from '../../src/game/kernel/modifiers';
import { createGame, stepGame } from '../../src/game/step';
import { canStartConstruction } from '../../src/game/systems/buildings';
import { isClothed, wearOutfits } from '../../src/game/systems/clothing';
import { stepHunting } from '../../src/game/systems/hunting';
import { estimateJobDailyGain, runWorkshops } from '../../src/game/systems/production';
import { feltTempC, jobPlace } from '../../src/game/systems/thermal';
import { createJournal } from '../../src/gameView/journal';
import { selectHudView } from '../../src/hud/hudView';

const knowing = (colony: Colony): Colony => ({ ...colony, knowledge: { ...colony.knowledge, opened: { hides: 1 } } });
const withFrame = (colony: Colony): Colony => ({
  ...colony,
  structures: [...colony.structures, { id: 'hide_frame:0', kind: 'hide_frame', position: { x: 6, z: 6 }, yaw: 0, state: 'standing' }],
});
const withShelter = (colony: Colony): Colony => ({
  ...colony,
  structures: [...colony.structures, { id: 'sewing_shelter:0', kind: 'sewing_shelter', position: { x: 7, z: -3 }, yaw: 0, state: 'standing' }],
});
const tailoring = (stocks: Parameters<typeof withStocks>[1]): Colony =>
  withStocks(withShelter(withFrame(knowing(createColony(1)))), { wood: 25, vegetable: 20, water: 12, ...stocks });

describe('from the beast to the outfit', () => {
  it('brings a raw hide back with the meat', () => {
    let colony = assignJob(createGame(5), 'hunting', 2);
    for (let day = 0; day < 12; day += 1) colony = stepHunting(withStocks(colony, { hide: stocksOf(colony).hide }), 1);
    expect(stocksOf(colony).hide).toBeGreaterThan(0);
    expect(stocksOf(colony).hide).toBe(colony.knowledge.work.hides);
  });

  it('opens the two workshops with the knowledge, and each trade with its workshop', () => {
    const plain = withStocks(createColony(1), { wood: 25 });
    const jobs = (colony: Colony) => resolveModifiers(colony).unlockedJobs;
    expect(canStartConstruction(plain, 'hide_frame')).toBe(false);
    expect(jobs(plain).has('sewing')).toBe(false);
    const open = knowing(plain);
    expect(canStartConstruction(open, 'hide_frame')).toBe(true);
    expect(canStartConstruction(open, 'sewing_shelter')).toBe(true);
    const trades = (colony: Colony) => [jobs(colony).has('scraping'), jobs(colony).has('sewing')];
    expect(trades(open)).toEqual([false, false]);
    expect(trades(withFrame(open))).toEqual([true, false]);
    expect(trades(withShelter(open))).toEqual([false, true]);
  });

  it('scrapes raw hides, then sews scraped ones, as the jobs panel says', () => {
    const scraping = assignJob(tailoring({ hide: 5 }), 'scraping', 1);
    expect(estimateJobDailyGain(scraping, 'scraping')).toBeCloseTo(BALANCE.hidesScrapedPerDay);
    expect(stocksOf(runWorkshops(scraping))).toMatchObject({ hide: 5 - BALANCE.hidesScrapedPerDay, scrapedHide: BALANCE.hidesScrapedPerDay });

    const sewing = assignJob(tailoring({ scrapedHide: 3 }), 'sewing', 1);
    expect(estimateJobDailyGain(sewing, 'sewing')).toBeCloseTo(BALANCE.outfitsSewnPerDay);
    expect(stocksOf(runWorkshops(sewing)).outfit).toBeCloseTo(BALANCE.outfitsSewnPerDay);
  });

  it('sews in the shelter, not outside', () => {
    expect(jobPlace(createColony(1), 'sewing')).not.toEqual({ x: 7, z: -3 });
    expect(jobPlace(tailoring({}), 'sewing')).toEqual({ x: 7, z: -3 });
  });

  it('waits when the step before gave nothing', () => {
    const sewing = assignJob(tailoring({ hide: 9 }), 'sewing', 1);
    expect(estimateJobDailyGain(sewing, 'sewing')).toBe(0);
    expect(stocksOf(runWorkshops(sewing))).toMatchObject({ hide: 9, outfit: 0 });
  });

  it('pays the hours spent sewing, even when the sewer leaves before the evening', () => {
    let colony: Colony = { ...assignJob(tailoring({ scrapedHide: 9 }), 'sewing', 1), paused: false, speed: 1 };
    const journal = createJournal(colony);
    const play = (until: (current: Colony) => boolean) => {
      while (!until(colony)) {
        const next = stepGame(colony, 0.5);
        journal.recordStep(colony, next.colony, next.events);
        colony = next.colony;
      }
    };
    play(({ hour }) => hour >= 14);
    const sewn = stocksOf(colony).outfit;
    expect(sewn).toBeGreaterThan(0);
    expect(sewn).toBeLessThan(BALANCE.outfitsSewnPerDay);
    colony = assignJob(assignJob(colony, 'sewing', 0), 'water', 1);
    play(({ day }) => day === 2);
    expect(stocksOf(colony).outfit).toBeCloseTo(sewn);
    expect(journal.entries.flatMap(({ details }) => details).filter((line) => line.startsWith('couture'))).toEqual([]);
  });

  it('gives no water to who takes the trade once the working day is over', () => {
    const until = (from: Colony, hour: number): Colony => {
      let colony = { ...from, paused: false, speed: 1 as const };
      while (colony.day === from.day && colony.hour < hour) colony = { ...stepGame(colony, 0.25).colony, speed: 1 };
      return colony;
    };
    const gathering = until(assignJob(withStocks(createGame(5), { vegetable: 0, water: 5 }), 'gathering', 1), 21.75);
    const late = assignJob(assignJob(gathering, 'gathering', 0), 'water', 1);
    const idle = assignJob(gathering, 'gathering', 0);
    expect(stocksOf(until(late, 25)).water - stocksOf(until(idle, 25)).water).toBeCloseTo(0);
  });

  it('gives each finished outfit to the coldest without one, and never two to the same', () => {
    const colony = tailoring({ outfit: 1.5 });
    const cold = { ...colony, people: colony.people.map((person) => ({ ...person, cold: person.id === 'tor' ? 40 : 10 })) };
    const events: DomainEvent[] = [];
    const one = wearOutfits(cold, (event) => events.push(event));
    expect(one.people.map(isClothed)).toEqual([false, true]);
    expect(stocksOf(one).outfit).toBeCloseTo(0.5);
    expect(events).toEqual([{ type: 'personClothed', personId: 'tor', day: 1 }]);
    const all = wearOutfits(withStocks(one, { outfit: 3 }));
    expect(all.people.every(isClothed)).toBe(true);
    expect(stocksOf(all).outfit).toBe(2);
  });

  it('warms who wears it in the cold, only them, and never overheats', () => {
    const colony = createColony(1);
    const [awa] = colony.people;
    const worn = { ...awa!, clothingWarmthC: BALANCE.outfitWarmthC };
    const winter = { ...colony, day: 17, hour: 3 };
    expect(feltTempC(winter, worn)).toBeCloseTo(feltTempC(winter, awa!) + BALANCE.outfitWarmthC);
    const noon = { ...colony, day: 2, hour: 14 };
    expect(feltTempC(noon, worn)).toBe(feltTempC(noon, awa!));
  });

  it('goes from hides to clothed people in a few days of play, and the journal says it', () => {
    let colony: Colony = assignJob(assignJob(tailoring({ hide: 6 }), 'scraping', 1), 'sewing', 1);
    const journal = createJournal(colony);
    for (let step = 0; step < 6 * 4; step += 1) {
      const before = { ...withStocks(colony, { ...stocksOf(colony), vegetable: 20, water: 12 }), paused: false, speed: 1 as const };
      const next = stepGame(before, 15);
      journal.recordStep(before, next.colony, next.events);
      colony = next.colony;
    }
    expect(colony.people.every(isClothed)).toBe(true);
    expect(selectHudView(colony).people.every(({ clothed }) => clothed)).toBe(true);
    const texts = journal.entries.map(({ text }) => text);
    expect(texts).toContain('Awa porte une tenue de peau');
    const details = journal.entries.flatMap((entry) => entry.details);
    expect(details.some((line) => line.startsWith('peaux : '))).toBe(true);
    expect(details).toContain('couture : aucune peau grattée, le cadre à peaux en donne');
  });
});
