import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { firstDayOfYear, seasonForDay } from '../../src/game/clock';
import { createColony, livingPeople, withStandingHuts, withStocks, type Colony } from '../../src/game/colony';
import { dispatchCommand, stepGame } from '../../src/game/step';
import { announceDueEvents, openYear, pendingDilemma } from '../../src/game/systems/events';
import { couplesOf, turnOfYear } from '../../src/game/systems/lineage';
import { milestoneOf } from '../../src/game/systems/milestone';
import { visitDay, visitorsOf } from '../../src/game/systems/visitors';
import { familyLines } from '../../src/gameView/peopleLabels';
import { newsOf } from '../../src/gameView/news';
import { selectHudView } from '../../src/hud/hudView';
import { answerDilemma } from '../support/answerDilemma';

const camp = (year: number, huts = 2, vegetable = 20, seed = 3): Colony => ({
  ...withStocks(withStandingHuts(createColony(seed), huts), { vegetable, water: 12 }),
  day: firstDayOfYear(year),
});
const visited = (colony: Colony): Colony => announceDueEvents({ ...colony, day: visitDay(colony), hour: BALANCE.visitHour }, () => undefined);
const step = (colony: Colony) => stepGame(colony, 0.1);

describe('people passing by', () => {
  it('come once every summer, from the second year on', () => {
    expect(visitDay(camp(1))).toBe(0);
    for (let year = 2; year < 12; year += 1) {
      const colony = camp(year);
      expect(seasonForDay(visitDay(colony))).toBe('lateSummer');
      expect(pendingDilemma(visited(colony))?.id).toBe('visitors');
    }
  });

  it('come again the year after they were answered', () => {
    const answered = answerDilemma(visited(camp(2)), 'leave');
    const later = openYear({ ...answered, day: firstDayOfYear(3) });
    expect(pendingDilemma(visited(later))?.id).toBe('visitors');
  });

  it('settle once when welcomed, as unrelated adults, and count for the milestone', () => {
    const asked = visited(camp(2));
    const names = visitorsOf(asked).map(({ name }) => name);
    const { colony, events } = step(answerDilemma(asked, 'welcome'));
    const newcomers = colony.people.slice(2);
    expect(newcomers.map(({ name }) => name)).toEqual(names);
    expect(newcomers.every((person) => person.age === 'adult' && person.parents === null)).toBe(true);
    expect(events.filter(({ type }) => type === 'personArrived')).toHaveLength(names.length);
    expect(newsOf(colony, events, [])[0]!.lines[0]).toContain(names[0]);
    expect(familyLines(colony.people, newcomers[0]!)[0]).toMatch(/Arrivée? d’ailleurs en l’an 2/);
    expect(milestoneOf(colony).people).toBe(2 + names.length);
    expect(step(colony).colony.people).toHaveLength(colony.people.length);
  });

  it('start the milestone from the day they arrive, not from their birth', () => {
    const seed = [...Array(40).keys()].find((index) => visitorsOf(visited(camp(2, 2, 20, index + 1))).length === 2)! + 1;
    const { colony, events } = step(answerDilemma(visited(camp(2, 2, 20, seed)), 'welcome'));
    expect(milestoneOf(colony).people).toBe(4);
    expect(milestoneOf(colony).heldDays).toBeLessThan(1);
    expect(events).toContainEqual({ type: 'milestoneMoved', change: 'started', day: colony.day });
  });

  it('leave without a trace when they are not welcomed', () => {
    const asked = visited(camp(2));
    expect(step(answerDilemma(asked, 'leave')).colony.people).toHaveLength(2);
  });

  it('cannot stay without a place or without food, and the question says why', () => {
    const question = (colony: Colony) => selectHudView(visited(colony)).activeDilemma!;
    const full = question(camp(2, 0));
    expect(full.text).toContain('huttes sont pleines');
    expect(full.choices.map(({ blocked }) => blocked)).toEqual([true, false, false]);
    const hungry = question(camp(2, 2, BALANCE.visitorRations - 1));
    expect(hungry.text).toContain('5 rations');
    const refused = dispatchCommand(visited(camp(2, 0)), { type: 'eventChoice', eventId: 'visitors', choiceId: 'welcome' }).colony;
    expect(pendingDilemma(refused)?.id).toBe('visitors');
  });

  it('never come in greater number than the camp can take', () => {
    for (let seed = 1; seed < 30; seed += 1) expect(visitorsOf(visited(camp(2, 1, 40, seed)))).toHaveLength(1);
  });

  it('give a partner to a child of the camp whose parents grew old', () => {
    const base = camp(9);
    const [awa, tor] = base.people;
    const runa = { ...awa!, id: 'born:2', name: 'Runa', bornYear: 5, parents: { mother: 'awa', father: 'tor' } };
    const old = [awa!, tor!].map((person) => ({ ...person, age: 'elder' as const }));
    let colony: Colony = { ...base, people: [...old, runa] };
    expect(couplesOf(colony)).toEqual([]);
    colony = step(answerDilemma(visited(colony), 'welcome')).colony;
    expect(couplesOf(colony)).toHaveLength(1);
    const spring = turnOfYear({ ...withStocks(colony, { vegetable: 30 }), day: firstDayOfYear(10) });
    expect(livingPeople(spring).some(({ parents }) => parents?.mother === 'born:2')).toBe(true);
  });
});
