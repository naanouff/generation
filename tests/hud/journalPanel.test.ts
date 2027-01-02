import { describe, expect, it } from 'vitest';
import { withStocks, type Colony } from '../../src/game/colony';
import { createPlayedColony, stepGame } from '../../src/game/kernel/runner';
import { createJournal, type Journal } from '../../src/gameView/journal';
import { createJournalKeeper, previousJournal } from '../../src/gameView/journalKeeper';
import { readGame } from '../../src/gameView/savedGame';

describe('journal storage', () => {
  it('keeps the last run readable once a new one starts', () => {
    const storage = countingStorage();
    const first = run(1);
    const keeper = createJournalKeeper(storage);
    keeper.follow(first.journal);
    keeper.keepGame(first.colony, first.journal, '');
    expect(previousJournal(storage)).toBeNull();

    const second = run(2);
    keeper.follow(second.journal);
    keeper.keepGame(second.colony, second.journal, '');
    expect(previousJournal(storage)).toContain('graine 1');
  });

  it('keeps the previous run when a game is resumed', () => {
    const storage = countingStorage();
    const first = run(1);
    createJournalKeeper(storage).keepGame(first.colony, first.journal, '');
    const resumed = createJournalKeeper(storage);
    resumed.resume(first.journal);
    resumed.keepGame(first.colony, first.journal, '');
    expect(previousJournal(storage)).toBeNull();
  });

  it('does not write the journal to storage when an entry is added during the day', () => {
    const storage = countingStorage();
    const { colony, journal } = run(1);
    const keeper = createJournalKeeper(storage);
    keeper.follow(journal);
    journal.warn(colony, 'une alerte');
    keeper.follow(journal);
    expect(storage.writes()).toBe(0);
  });

  it('writes the journal once when the day settles', () => {
    const storage = countingStorage();
    const { colony, journal } = run(1);
    const keeper = createJournalKeeper(storage);
    keeper.follow(journal);
    expect(keeper.keepGame(colony, journal, '')).toBe('kept');
    expect(storage.writes('tison.journal.current')).toBe(1);
  });

  it('still saves the game when the journal text no longer fits', () => {
    const { colony, journal } = run(1);
    const unlimited = countingStorage();
    createJournalKeeper(unlimited).keepGame(colony, journal, '');
    const saved = unlimited.getItem('tison.save')!.length;

    const tight = countingStorage(saved + 20);
    expect(createJournalKeeper(tight).keepGame(colony, journal, '')).toBe('gameOnly');
    expect(readGame(tight).status).toBe('ready');
  });

  it('gives the room of the old texts to a game that grew', () => {
    const { colony, journal } = run(1);
    const unlimited = countingStorage();
    createJournalKeeper(unlimited).keepGame(colony, journal, '');
    const storage = countingStorage(unlimited.getItem('tison.save')!.length + 50);
    storage.setItem('tison.journal.current', 'x'.repeat(40));
    storage.setItem('tison.journal.previous', 'x'.repeat(40));
    const keeper = createJournalKeeper(storage);
    keeper.resume(journal);
    expect(keeper.keepGame(colony, journal, '')).toBe('gameOnly');
    expect(readGame(storage).status).toBe('ready');
  });

  it('says when nothing can be kept', () => {
    const { colony, journal } = run(1);
    expect(createJournalKeeper(countingStorage(10)).keepGame(colony, journal, '')).toBe('refused');
  });
});

function run(seed: number): { colony: Colony; journal: Journal } {
  const start = withStocks(createPlayedColony(seed), { vegetable: 20, water: 12, wood: 25, stone: 4 });
  const journal = createJournal(start);
  const { colony, events } = stepGame({ ...start, paused: false }, 1);
  journal.recordStep(start, colony, events);
  return { colony, journal };
}

function countingStorage(quota = Infinity) {
  const cells = new Map<string, string>();
  const written: string[] = [];
  return {
    getItem: (key: string) => cells.get(key) ?? null,
    setItem(key: string, value: string) {
      const others = [...cells].reduce((sum, [name, text]) => (name === key ? sum : sum + text.length), 0);
      if (others + value.length > quota) throw new Error('QuotaExceededError');
      cells.set(key, value);
      written.push(key);
    },
    removeItem: (key: string) => void cells.delete(key),
    writes: (key?: string) => written.filter((name) => !key || name === key).length,
  };
}
