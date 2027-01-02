import type { Colony } from '../game/colony';
import { journalText, type Journal } from './journal';
import { writeGame, type SaveStorage } from './savedGame';

const CURRENT_KEY = 'tison.journal.current';
const PREVIOUS_KEY = 'tison.journal.previous';

/** `gameOnly` : la partie est gardée, son journal en texte ne tient plus. `refused` : rien n’est gardé. */
export type KeepResult = 'kept' | 'gameOnly' | 'refused';

export type JournalKeeper = {
  /** Une partie reprise continue son journal : la précédente reste la précédente. */
  resume: (journal: Journal) => void;
  /** À chaque image : n’écrit qu’au premier regard sur une nouvelle partie, dont la précédente reste lisible. */
  follow: (journal: Journal) => void;
  /** Range la partie, puis son journal en texte avec la place qui reste. */
  keepGame: (colony: Colony, journal: Journal, trails: string) => KeepResult;
  /** Le journal en texte seul : une partie finie se relit, mais ne se reprend pas. */
  keepText: (colony: Colony, journal: Journal) => boolean;
};

export function createJournalKeeper(storage: SaveStorage): JournalKeeper {
  let followed: Journal | null = null;

  const follow = (journal: Journal): void => {
    if (journal === followed) return;
    followed = journal;
    const last = read(storage, CURRENT_KEY);
    if (last !== null) write(storage, PREVIOUS_KEY, last);
  };

  const keepText = (colony: Colony, journal: Journal): boolean => {
    follow(journal);
    return write(storage, CURRENT_KEY, journalText(journal, colony));
  };

  return {
    resume(journal) {
      followed = journal;
    },
    follow,
    keepText,
    keepGame(colony, journal, trails) {
      follow(journal);
      const save = (): boolean => writeGame(storage, colony, journal, trails);
      if (!save()) {
        // La partie passe avant les textes : ils rendent leur place, et le journal reste dans la partie.
        remove(storage, CURRENT_KEY);
        if (save()) return 'gameOnly';
        remove(storage, PREVIOUS_KEY);
        return save() ? 'gameOnly' : 'refused';
      }
      return keepText(colony, journal) ? 'kept' : 'gameOnly';
    },
  };
}

export function previousJournal(storage: Pick<Storage, 'getItem'>): string | null {
  return read(storage, PREVIOUS_KEY);
}

function read(storage: Pick<Storage, 'getItem'>, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function write(storage: SaveStorage, key: string, text: string): boolean {
  try {
    storage.setItem(key, text);
    return true;
  } catch {
    return false;
  }
}

function remove(storage: SaveStorage, key: string): void {
  try {
    storage.removeItem(key);
  } catch {
    // Un stockage fermé n’a rien gardé.
  }
}
