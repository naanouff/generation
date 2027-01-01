import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { assignJob, createColony, type Colony } from '../../src/game/colony';
import { fatigueLines, restAdvice } from '../../src/gameView/fatigueLabels';
import { createJournal } from '../../src/gameView/journal';
import { selectHudView } from '../../src/hud/hudView';

const YEAR_TWO = BALANCE.lateSummerDays + BALANCE.autumnDays + BALANCE.winterDays + 1;

/** Awa puis Tor, à cette fatigue, chacun à son poste. */
function working(awa: number, tor: number, day = YEAR_TWO): Colony {
  const base = { ...createColony(1), day };
  const busy = assignJob(assignJob(base, 'wood', 1), 'water', 1);
  return { ...busy, people: busy.people.map((person, index) => ({ ...person, fatigue: index === 0 ? awa : tor })) };
}

describe('fatigue on screen', () => {
  it('says on the card what fatigue costs and how to rest', () => {
    const [awa, tor] = working(72, 20).people;
    expect(fatigueLines(awa!)).toEqual(['Fatigue 72 : épuisée, son travail rend un tiers de moins', 'Un jour sans métier la repose']);
    expect(fatigueLines(tor!)).toEqual(['Fatigue 20']);
  });

  it('advises to leave someone free before anyone is exhausted, only when nobody is', () => {
    expect(restAdvice(working(10, 20))).toBeNull();
    expect(restAdvice(working(10, 50))).toBe('Tor fatigue. Laissez une personne sans métier : chaque matin, la plus fatiguée se repose.');
    expect(restAdvice(assignJob(working(10, 50), 'water', 0))).toBeNull();
  });

  it('keeps the first year free of fatigue on screen', () => {
    expect(selectHudView(working(0, 0, 3)).people.map(({ fatigue }) => fatigue)).toEqual([null, null]);
    expect(selectHudView(working(12, 0)).people.map(({ fatigue }) => fatigue)).toEqual([12, 0]);
  });

  it('is written in the journal the day someone gets exhausted', () => {
    const before = working(58, 20);
    const journal = createJournal(before);
    journal.recordStep(before, working(63, 20), []);
    expect(journal.entries.map(({ text }) => text)).toContain('Awa : fatigue 63, son travail rend un tiers de moins. Laissez quelqu’un sans métier');
  });
});
