import { describe, expect, it } from 'vitest';
import { firstDayOfYear } from '../../src/game/clock';
import { BALANCE } from '../../src/game/balance';
import { createColony, withStandingHuts, withStocks, type Colony } from '../../src/game/colony';
import type { DomainEvent } from '../../src/game/kernel/events';
import { turnOfYear } from '../../src/game/systems/lineage';
import type { DayFlows } from '../../src/gameView/journal';
import { newsOf } from '../../src/gameView/news';

function springNews(colony: Colony, days: DayFlows[] = []) {
  const events: DomainEvent[] = [{ type: 'daySettled', day: colony.day - 1 }];
  const after = turnOfYear(colony, (event) => events.push(event));
  return newsOf(after, events, days);
}

const spring = (year: number, vegetable: number, huts: number): Colony => ({
  ...withStocks(withStandingHuts(createColony(3), huts), { vegetable }),
  day: firstDayOfYear(year),
});

const gathered = (day: number, amount: number): DayFlows => ({
  day,
  amount: (resource, reason) => (resource === 'vegetable' && reason === 'harvest' ? amount : 0),
});

describe('news of the camp', () => {
  it('tells nothing on an ordinary day', () => {
    expect(newsOf({ ...createColony(1), day: 9 }, [{ type: 'daySettled', day: 8 }], [])).toEqual([]);
  });

  it('tells what an opened knowledge brings', () => {
    const [news] = newsOf(createColony(1), [{ type: 'knowledgeOpened', id: 'hides', day: 4 }], []);
    expect(news!.title).toBe('Savoir ouvert : Peaux');
    expect(news!.lines.join(' ')).toContain(`${BALANCE.outfitWarmthC} °C`);
  });

  it('counts the years held, and names the child born', () => {
    const [news] = springNews(spring(3, 20, 1));
    expect(news!.title).toBe('Le camp a tenu 2 ans');
    expect(news!.lines.join(' ')).toMatch(/Naissance : \S+, (fille|fils) d’Awa et de Tor/);
  });

  it('says why no child was born', () => {
    const lines = (colony: Colony) => springNews(colony)[0]!.lines.join(' ');
    expect(lines(spring(2, 14.6, 1))).toContain('il faut 15 rations en réserve, il y en avait 14');
    expect(lines(spring(2, 20, 0))).toContain('il faut une place libre dans une hutte');
    const alone = spring(2, 20, 1);
    expect(lines({ ...alone, people: alone.people.map((person) => ({ ...person, sex: 'man' as const })) })).toContain('il faut un couple');
  });

  it('compares the food brought back with the years before', () => {
    const year = (n: number, amount: number) => gathered(firstDayOfYear(n) + 2, amount);
    const food = (days: DayFlows[]) => springNews(spring(4, 20, 1), days)[0]!.lines[0];
    expect(food([year(1, 30), year(2, 40), year(3, 50)])).toBe('50 rations rapportées cette année : votre meilleure récolte.');
    expect(food([year(1, 30), year(2, 60), year(3, 50)])).toBe('50 rations rapportées cette année. Le record est de 60, en l’an 2.');
  });
});
