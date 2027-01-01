import { describe, expect, it } from 'vitest';
import { createPlayedColony, dispatchCommand, stepGame } from '../../src/game/kernel/runner';
import type { DomainEvent } from '../../src/game/kernel/events';
import { highlightsOf } from '../../src/gameView/highlights';
import { createJournal } from '../../src/gameView/journal';

const colony = createPlayedColony(1);
const tell = (...events: DomainEvent[]) => highlightsOf(colony, events, []);

describe('highlights', () => {
  it('names what a person died of', () => {
    const wounds = { ...colony.people[0]!.wounds, cold: 60 };
    const mourning = { ...colony, people: colony.people.map((person) => ({ ...person, alive: false, health: 0, diedOn: 1, wounds })) };
    const [told] = highlightsOf(mourning, [{ type: 'personDied', personId: 'tor', day: 1, hour: 3 }], []);
    expect(told!.text).toBe('Tor est mort de froid.');
  });

  it('tells a knowledge in the words of the game', () => {
    const [knowledge] = tell({ type: 'knowledgeOpened', id: 'fishing', day: 1 });
    expect(knowledge).toMatchObject({ day: colony.day, title: 'Nouveau savoir : Pêche' });
  });

  it('welcomes people who come together in one line', () => {
    const told = tell({ type: 'personArrived', personId: 'awa', day: 1 }, { type: 'personArrived', personId: 'tor', day: 1 });
    expect(told).toHaveLength(1);
    expect(told[0]).toMatchObject({ title: '2 personnes accueillies', text: 'Awa et Tor viennent vivre au camp.' });
  });

  it('tells a first time only once', () => {
    const clothed: DomainEvent = { type: 'personClothed', personId: 'awa', day: 1 };
    const first = highlightsOf(colony, [clothed], []);
    expect(first).toHaveLength(1);
    expect(highlightsOf(colony, [clothed], first)).toEqual([]);
  });

  it('never tells orders nor the daily account', () => {
    let played = createPlayedColony(1);
    const journal = createJournal(played);
    const ordered = dispatchCommand(played, { type: 'assign', job: 'wood', delta: 1 }).colony;
    journal.recordCommand({ type: 'assign', job: 'wood', delta: 1 }, played, ordered);
    played = ordered;
    while (played.day < 3) {
      const step = stepGame({ ...played, paused: false }, 0.1);
      journal.recordStep(played, step.colony, step.events);
      played = step.colony;
    }
    expect(journal.entries.some(({ kind }) => kind === 'day')).toBe(true);
    expect(journal.state().highlights).toEqual([]);
  });
});
