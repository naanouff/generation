const LIMIT = 100;

export type History<T> = {
  past: readonly T[];
  present: T;
  future: readonly T[];
  /** Le dernier état enregistré : tant que `present` en diffère, il reste du travail à enregistrer. */
  saved: T;
};

export function createHistory<T>(present: T): History<T> {
  return { past: [], present, future: [], saved: present };
}

export function pushHistory<T>(history: History<T>, next: T): History<T> {
  if (next === history.present) return history;
  return { ...history, past: [...history.past, history.present].slice(-LIMIT), present: next, future: [] };
}

export function undoHistory<T>(history: History<T>): History<T> {
  const previous = history.past.at(-1);
  if (previous === undefined) return history;
  return { ...history, past: history.past.slice(0, -1), present: previous, future: [history.present, ...history.future] };
}

export function redoHistory<T>(history: History<T>): History<T> {
  const [next, ...future] = history.future;
  if (next === undefined) return history;
  return { ...history, past: [...history.past, history.present], present: next, future };
}

export function markSaved<T>(history: History<T>): History<T> {
  return { ...history, saved: history.present };
}
