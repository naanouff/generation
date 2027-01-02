import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { firstDayOfYear } from '../../src/game/clock';
import { createColony, stocksOf, withStandingHuts, withStocks, type Colony } from '../../src/game/colony';
import { stepGame } from '../../src/game/step';
import { announceDueEvents, openYear, pendingDilemma } from '../../src/game/systems/events';
import { totalRations } from '../../src/game/systems/needs';
import { visitDay } from '../../src/game/systems/visitors';
import { newsOf } from '../../src/gameView/news';
import { selectHudView } from '../../src/hud/hudView';
import { answerDilemma } from '../support/answerDilemma';

const camp = (huts: number, vegetable: number): Colony => ({
  ...withStocks(withStandingHuts(createColony(3), huts), { vegetable, water: 12 }),
  day: firstDayOfYear(2),
});
const visited = (colony: Colony): Colony => announceDueEvents({ ...colony, day: visitDay(colony), hour: BALANCE.visitHour }, () => undefined);
const step = (colony: Colony) => stepGame(colony, 0.01);

describe('the first seeds', () => {
  it('are left against a shared meal, even when every hut is full', () => {
    const { colony, events } = step(answerDilemma(visited(camp(0, 12)), 'share'));
    expect(colony.seedsOn).toBe(colony.day);
    expect(colony.people).toHaveLength(2);
    expect(totalRations(colony)).toBeCloseTo(12 - BALANCE.sharedMealRations, 6);
    expect(events).toContainEqual(expect.objectContaining({ type: 'stockMoved', resource: 'vegetable', reason: 'share' }));
    expect(newsOf(colony, events, []).map(({ title }) => title)).toContain('Un sac de graines');
  });

  it('cost a single meal, however long the game goes on', () => {
    const once = step(answerDilemma(visited(camp(0, 12)), 'share')).colony;
    const later = step(once);
    expect(later.events.filter(({ type }) => type === 'seedsReceived')).toEqual([]);
    expect(stocksOf(later.colony).vegetable).toBeCloseTo(stocksOf(once).vegetable, 6);
  });

  it('come with those who are welcomed too, without a meal', () => {
    const { colony } = step(answerDilemma(visited(camp(2, 12)), 'welcome'));
    expect(colony.seedsOn).toBe(colony.day);
    expect(totalRations(colony)).toBeCloseTo(12, 6);
  });

  it('do not come when the travellers are sent away', () => {
    expect(step(answerDilemma(visited(camp(2, 12)), 'leave')).colony.seedsOn).toBeNull();
  });

  it('cannot be had with an empty store', () => {
    const asked = visited(camp(2, BALANCE.sharedMealRations - 1));
    expect(selectHudView(asked).activeDilemma!.choices).toContainEqual({ choiceId: 'share', label: 'Partager un repas', note: null, blocked: true });
    expect(pendingDilemma(answerDilemma(asked, 'share'))?.id).toBe('visitors');
  });

  it('are not offered twice: one sack is enough', () => {
    const seeded = step(answerDilemma(visited(camp(0, 20)), 'share')).colony;
    const again = visited(openYear({ ...seeded, day: firstDayOfYear(3) }));
    const { choices, text } = selectHudView(again).activeDilemma!;
    expect(choices.map(({ choiceId }) => choiceId)).toEqual(['welcome', 'leave']);
    expect(text).not.toContain('graines');
    expect(pendingDilemma(answerDilemma(again, 'share'))?.id).toBe('visitors');
  });
});
