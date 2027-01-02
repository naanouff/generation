import { describe, expect, it } from 'vitest';
import { safeStorage, type GameStorage } from '../src/safeStorage';

describe('safe storage', () => {
  it('falls back to memory when the browser storage throws', () => {
    const { storage, lasting } = safeStorage(() => {
      throw new Error('SecurityError');
    });
    expect(lasting).toBe(false);
    expect(storage.getItem('tison.save')).toBeNull();
    storage.setItem('tison.save', 'partie');
    expect(storage.getItem('tison.save')).toBe('partie');
    storage.removeItem('tison.save');
    expect(storage.getItem('tison.save')).toBeNull();
  });

  it('keeps the browser storage when it is only full, so the saved game can still be read', () => {
    const full: GameStorage = {
      getItem: () => 'partie',
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => undefined,
    };
    expect(safeStorage(() => full)).toEqual({ storage: full, lasting: true });
  });
});
