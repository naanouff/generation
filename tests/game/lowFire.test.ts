import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { firstDayOfYear, seasonForDay, seasonStart } from '../../src/game/clock';
import { stocksOf, withStocks, type Colony } from '../../src/game/colony';
import { fireLitOf, housingPlacesOf } from '../../src/game/colonyState';
import type { DomainEvent } from '../../src/game/kernel/events';
import { resolveModifiers } from '../../src/game/kernel/modifiers';
import { stepGame } from '../../src/game/kernel/runner';
import { constructionObstacle } from '../../src/game/systems/buildings';
import { announceDueEvents, offeredChoices, pendingDilemma } from '../../src/game/systems/events';
import { bankTrees, COMMON_HUT, coldSnapEnd, isHuddled, lowFireOf, coldSnapOf } from '../../src/game/systems/lowFire';
import { feltTempC } from '../../src/game/systems/thermal';
import { valleyYear } from '../../src/game/systems/valleyTally';
import { growVegetation } from '../../src/game/systems/vegetation';
import { answerDilemma } from '../support/answerDilemma';
import { createSettledGame } from '../support/settledCamp';

const FULL = { dried: 30, vegetable: 5, water: 12 };

/** Le camp au premier matin du coup de froid de l’année dite, avec ce bois. */
function coldMorning(year: number, wood: number, offset = 0): Colony {
  const startDay = seasonStart(year, 'winter')! + 2;
  const colony = createSettledGame(3);
  return withStocks(
    { ...colony, day: startDay + offset, hour: 8, paused: false, events: { coldSnap: { startDay, announced: false, choice: null } } },
    { ...FULL, wood }
  );
}

function posed(year: number, wood: number): Colony {
  return announceDueEvents(coldMorning(year, wood), () => undefined);
}

/** Joue `days` jours pleins, et rend tout ce qui s’est passé. */
function play(colony: Colony, days: number): { colony: Colony; events: DomainEvent[] } {
  const events: DomainEvent[] = [];
  let next = colony;
  const last = colony.day + days;
  while (next.day < last && next.outcome === 'playing') {
    const step = stepGame({ ...next, paused: false, speed: 1 }, 1);
    events.push(...step.events);
    next = pendingDilemma(step.colony) ? answerDilemma(step.colony) : step.colony;
  }
  return { colony: next, events };
}

describe('the low fire', () => {
  it('asks once, when the wood cannot last the cold, from the second year on', () => {
    expect(pendingDilemma(posed(1, 5))).toBeNull();
    expect(pendingDilemma(posed(2, 24))).toBeNull();
    const asked = posed(2, 23);
    expect(pendingDilemma(asked)?.id).toBe('lowFire');
    expect(asked.paused).toBe(true);
    expect(lowFireOf(asked)).toEqual({ day: asked.day, choice: null });
    const later = { ...coldMorning(3, 0), events: answerDilemma(asked, 'huddle').events };
    expect(pendingDilemma(announceDueEvents(later, () => undefined))).toBeNull();
  });

  it('takes the place of the question of the cold that winter, and warns the day before', () => {
    const events: DomainEvent[] = [];
    const eve = { ...coldMorning(2, 10), day: coldMorning(2, 10).day - 1 };
    expect(pendingDilemma(announceDueEvents(eve, (event) => events.push(event)))).toBeNull();
    expect(events).toEqual([{ type: 'coldComing', day: eve.day }]);
    const stocked = withStocks(eve, { ...FULL, wood: 40 });
    expect(pendingDilemma(announceDueEvents(stocked, () => undefined))?.id).toBe('coldSnap');
  });

  it('comes to a farsighted camp too: the cold of the third year lasts until the wood is gone', () => {
    const start = coldMorning(3, 45);
    expect(pendingDilemma(announceDueEvents(start, () => undefined))).toBeNull();
    const { events } = play(start, firstDayOfYear(4) - start.day + 6);
    const asked = events.find((event) => event.type === 'dilemmaAnnounced');
    expect(asked).toMatchObject({ eventId: 'lowFire' });
    expect(asked!.day - start.day).toBeLessThanOrEqual(6);
    expect(asked!.day).toBeGreaterThanOrEqual(firstDayOfYear(4));
  });

  it('rolls the next winter once that cold is over', () => {
    const asked = announceDueEvents({ ...coldMorning(3, 2), day: firstDayOfYear(4) }, () => undefined);
    expect(pendingDilemma(asked)?.id).toBe('lowFire');
    const over = { ...answerDilemma(asked, 'huddle'), day: coldSnapEnd(asked) };
    expect(coldSnapOf(announceDueEvents(over, () => undefined)).startDay).toBeGreaterThan(seasonStart(4, 'winter')!);
  });

  it('burns winter wood even when that cold runs into spring', () => {
    const spring = { ...coldMorning(3, 100), day: firstDayOfYear(4) };
    const late = { ...spring, events: { ...spring.events, coldSnap: { ...coldSnapOf(spring), startDay: spring.day } } };
    expect(seasonForDay(late.day)).toBe('spring');
    expect(resolveModifiers(late).fireWoodFactor * BALANCE.fireWoodSpring).toBe(BALANCE.fireWoodWinter * BALANCE.coldSnapFireFactor);
  });

  it('lasts a little longer than the question, then ends', () => {
    const asked = posed(3, 2);
    expect(coldSnapEnd(asked)).toBe(asked.day + BALANCE.coldSnapDays);
    const late = announceDueEvents(coldMorning(3, 2, 6), () => undefined);
    expect(coldSnapEnd(late)).toBe(late.day + BALANCE.lowFireColdDays);
  });
});

describe('felling the bank', () => {
  it('keeps the fire, fills the wood pile, and costs cold and tiredness to those who work', () => {
    const asked = posed(2, 3);
    const trees = bankTrees(asked).length;
    expect(trees).toBeGreaterThan(12);
    const { colony, events } = stepGame(answerDilemma(asked, 'fell'), 0.01);
    expect(events).toContainEqual(expect.objectContaining({ type: 'bankFelled', trees }));
    expect(stocksOf(colony).wood).toBeCloseTo(BALANCE.woodPileCapacity);
    const [adult, child] = ['awa', 'sami'].map((id) => colony.people.find((person) => person.id === id)!);
    expect(adult!.cold).toBeGreaterThanOrEqual(BALANCE.bankFellingCold - 1);
    expect(child!.cold).toBeLessThan(5);
    expect(valleyYear(colony, 2).treesFelled).toBeGreaterThan(12);
    const after = play(colony, 4).colony;
    expect(fireLitOf(after)).toBe(true);
    expect(after.people.every(({ alive }) => alive)).toBe(true);
  });

  it('leaves stumps where nothing grows back, still there the next year', () => {
    let colony = stepGame(answerDilemma(posed(2, 3), 'fell'), 0.01).colony;
    const stumps = colony.resourceNodes.filter(({ kind }) => kind === 'stump').length;
    for (let day = firstDayOfYear(3); day < firstDayOfYear(4); day += 1) colony = growVegetation({ ...colony, day });
    expect(bankTrees(colony)).toEqual([]);
    expect(colony.resourceNodes.filter(({ kind }) => kind === 'stump')).toHaveLength(stumps);
  });

  it('is refused when the bank has no wood left to give', () => {
    const asked = posed(2, 3);
    const bare = { ...asked, resourceNodes: asked.resourceNodes.filter((node) => !bankTrees(asked).includes(node)) };
    const def = pendingDilemma(bare)!;
    expect(def.blockedChoices!(bare)).toEqual(['fell']);
    expect(offeredChoices(def, bare)).toHaveLength(2);
    expect(answerDilemma(bare, 'fell')).toBe(bare);
  });
});

describe('huddling in one hut', () => {
  const huddled = (wood = 3): Colony => stepGame(answerDilemma(posed(2, wood), 'huddle'), 0.01).colony;

  it('raises the common hut, which lodges nobody and cannot be built', () => {
    const colony = huddled();
    expect(colony.structures.filter(({ kind }) => kind === COMMON_HUT)).toHaveLength(1);
    expect(housingPlacesOf(colony)).toBe(housingPlacesOf(posed(2, 3)));
    expect(constructionObstacle(posed(2, 3), COMMON_HUT)).toBe('closed');
    expect(bankTrees(colony).length).toBeGreaterThan(12);
  });

  it('stops the work but keeps each one on their job, and makes even no wood last', () => {
    const base = huddled(0);
    const colony = { ...base, assignments: { ...base.assignments, wood: 2 }, people: base.people.map((person, index) => (index < 2 ? { ...person, job: 'wood' as const } : person)) };
    const after = play(colony, 2).colony;
    expect(stocksOf(after).wood).toBe(0);
    expect(fireLitOf(after)).toBe(true);
    expect(after.assignments.wood).toBe(2);
    const back = play(after, 2).colony;
    expect(isHuddled(back)).toBe(false);
    expect(valleyYear(back, 2).treesFelled + stocksOf(back).wood).toBeGreaterThan(0);
  });

  it('keeps everyone indoors by day, the homeless too', () => {
    const colony = { ...huddled(), hour: 12 };
    const roofless = { ...colony, structures: colony.structures.filter(({ kind }) => kind !== 'hut') };
    expect(feltTempC(roofless, roofless.people[0]!)).toBeCloseTo(feltTempC(colony, colony.people[0]!));
  });
});
