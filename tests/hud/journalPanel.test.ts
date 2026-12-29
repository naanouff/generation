import { describe, expect, it } from 'vitest';
import { archiveJournal, previousJournal, saveJournal } from '../../src/hud/journalPanel';

describe('journal storage', () => {
  it('keeps the last run readable once a new one starts', () => {
    const cells = new Map<string, string>();
    const storage = {
      getItem: (key: string) => cells.get(key) ?? null,
      setItem: (key: string, value: string) => void cells.set(key, value),
    };
    expect(previousJournal(storage)).toBeNull();
    archiveJournal(storage);
    saveJournal(storage, 'first run');
    expect(previousJournal(storage)).toBeNull();
    archiveJournal(storage);
    saveJournal(storage, 'second run');
    expect(previousJournal(storage)).toBe('first run');
  });
});
