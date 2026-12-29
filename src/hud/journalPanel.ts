import type { Colony } from '../game/colony';
import { clockLabel, journalText, type Journal, type JournalEntry } from '../gameView/journal';

const CURRENT_KEY = 'tison.journal.current';
const PREVIOUS_KEY = 'tison.journal.previous';

type JournalStorage = Pick<Storage, 'getItem' | 'setItem'>;

export type JournalPanel = {
  sync: (journal: Journal, colony: Colony) => void;
  /** Une partie reprise continue son journal : la précédente reste la précédente. */
  resume: (journal: Journal) => void;
  setOpen: (open: boolean) => void;
};

/** A new run starts: the last one stays readable, even after a page reload. */
export function archiveJournal(storage: JournalStorage): void {
  const last = storage.getItem(CURRENT_KEY);
  if (last) write(storage, PREVIOUS_KEY, last);
}

export function saveJournal(storage: JournalStorage, text: string): void {
  write(storage, CURRENT_KEY, text);
}

function write(storage: JournalStorage, key: string, text: string): void {
  try {
    storage.setItem(key, text);
  } catch {
    // A full or closed storage must not stop the game: the journal stays readable in memory.
  }
}

export function previousJournal(storage: JournalStorage): string | null {
  return storage.getItem(PREVIOUS_KEY);
}

export function mountJournalPanel(storage: JournalStorage, onOpen: () => void): JournalPanel {
  const panel = required<HTMLElement>('#hud-journal');
  const toggle = required<HTMLButtonElement>('#hud-journal-toggle');
  const list = required<HTMLElement>('#hud-journal-list');
  const status = required<HTMLElement>('#hud-journal-status');
  const tabs = [...panel.querySelectorAll<HTMLButtonElement>('[data-journal]')];
  let shown: 'current' | 'previous' = 'current';
  let live: { journal: Journal; colony: Colony } | null = null;
  let savedJournal: Journal | null = null;
  let savedCount = 0;
  let paintedKey = '';

  const text = (): string =>
    shown === 'previous' ? (previousJournal(storage) ?? '') : live ? journalText(live.journal, live.colony) : '';

  const paint = (): void => {
    if (panel.hidden || !live) return;
    const key = `${shown}:${live.colony.seed}:${live.journal.entries.length}`;
    if (key === paintedKey) return;
    paintedKey = key;
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.journal === shown));
    list.replaceChildren(
      ...(shown === 'current'
        ? [...live.journal.entries].reverse().map(entryRow)
        : [plainRow(previousJournal(storage) ?? 'Aucune partie précédente.')])
    );
  };

  const setOpen = (open: boolean): void => {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-pressed', String(open));
    status.textContent = '';
    if (!open) return;
    onOpen();
    paint();
  };

  toggle.addEventListener('click', () => setOpen(panel.hidden));
  required<HTMLButtonElement>('#hud-journal-close').addEventListener('click', () => setOpen(false));
  required<HTMLButtonElement>('#hud-report-journal').addEventListener('click', () => {
    shown = 'current';
    setOpen(true);
  });
  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      shown = tab.dataset.journal === 'previous' ? 'previous' : 'current';
      status.textContent = '';
      paint();
    });
  }
  required<HTMLButtonElement>('#hud-journal-copy').addEventListener('click', () => {
    navigator.clipboard.writeText(text()).then(
      () => {
        status.textContent = 'Journal copié.';
      },
      () => {
        status.textContent = 'Copie refusée par le navigateur : utilise le téléchargement.';
      }
    );
  });
  required<HTMLButtonElement>('#hud-journal-save').addEventListener('click', () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([text()], { type: 'text/plain;charset=utf-8' }));
    link.download = `tison-journal-${shown === 'previous' ? 'precedent' : live?.colony.seed}.txt`;
    link.click();
    URL.revokeObjectURL(link.href);
  });
  window.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLInputElement || event.ctrlKey || event.metaKey) return;
    if (event.key === 'j' || event.key === 'J') setOpen(panel.hidden);
  });

  return {
    setOpen,
    resume(journal) {
      savedJournal = journal;
    },
    sync(journal, colony) {
      live = { journal, colony };
      if (journal !== savedJournal || journal.entries.length !== savedCount) {
        if (journal !== savedJournal) archiveJournal(storage);
        savedJournal = journal;
        savedCount = journal.entries.length;
        saveJournal(storage, journalText(journal, colony));
      }
      paint();
    },
  };
}

function entryRow(entry: JournalEntry): HTMLElement {
  const row = document.createElement('li');
  const alert = entry.kind === 'warning' || entry.kind === 'death';
  row.className = `rounded-xl px-2 py-1.5 ${entry.kind === 'day' ? 'bg-ink/10' : 'bg-ink/5'}`;
  const head = document.createElement('p');
  head.className = 'm-0 flex gap-2';
  const time = document.createElement('span');
  time.className = 'shrink-0 tabular-nums text-ink/70';
  time.textContent = `J${entry.day} ${clockLabel(entry.hour)}`;
  const text = document.createElement('span');
  if (alert) text.className = 'hud-alert';
  text.textContent = entry.text;
  head.append(time, text);
  row.append(head, ...entry.details.map(detailRow));
  return row;
}

function detailRow(detail: string): HTMLElement {
  const row = document.createElement('p');
  row.className = 'm-0 mt-0.5 text-ink/80';
  row.textContent = detail;
  return row;
}

function plainRow(text: string): HTMLElement {
  const row = document.createElement('li');
  row.className = 'whitespace-pre-wrap break-words';
  row.textContent = text;
  return row;
}

function required<T extends HTMLElement>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`Journal incomplet : ${selector}`);
  return node;
}
