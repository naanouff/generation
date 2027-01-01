import { useCallback, useEffect, useState } from 'react';
import { castId, FOUNDERS, type CastMember } from '../avatar/cast';
import type { Cast } from '../avatar/cast';
import { usualHairdo } from '../avatar/hairdo';
import { PLAIN_SHAPE } from '../avatar/shape';
import { PLAIN_AVATAR } from '../avatar/traits';
import { createHistory, markSaved, pushHistory, redoHistory, undoHistory, type History } from '../cinematic/history';
import { loadCast, saveCast } from './castClient';

/** La distribution en cours de réglage : annuler, rétablir, enregistrer. */
export function useCast(report: (message: string) => void) {
  const [history, setHistory] = useState<History<Cast> | null>(null);
  const [chosen, setChosen] = useState('awa');
  /** L’état d’avant le geste : un curseur tiré ne compte que pour une étape. */
  const [draft, setDraft] = useState<Cast | null>(null);

  useEffect(() => {
    loadCast().then((cast) => setHistory(createHistory(cast)), (error: Error) => report(error.message));
  }, [report]);

  const cast = draft ?? history?.present ?? [];
  const member = cast.find((person) => person.id === chosen) ?? cast[0] ?? null;
  const dirty = history !== null && cast !== history.saved;

  const commit = useCallback((next: Cast) => {
    setDraft(null);
    setHistory((held) => held && pushHistory(held, next));
  }, []);

  const patched = (patch: Partial<Omit<CastMember, 'id'>>): Cast =>
    cast.map((person) => (person === member ? { ...person, ...patch } : person));

  const add = (): void => {
    const name = 'Nouveau';
    const id = castId(name, cast);
    const model = member ?? { body: 'corps-f-adulte', avatar: PLAIN_AVATAR, shape: PLAIN_SHAPE, outfit: 'bare', hairdo: usualHairdo('corps-f-adulte') };
    commit([...cast, { ...model, id, name }]);
    setChosen(id);
  };

  const remove = (): void => {
    if (!member || FOUNDERS.includes(member.id)) return;
    commit(cast.filter((person) => person !== member));
    setChosen(FOUNDERS[0]!);
  };

  const save = useCallback(async () => {
    if (!history) return;
    const next = draft ? pushHistory(history, draft) : history;
    try {
      await saveCast(next.present);
      setDraft(null);
      // Ce qui a changé pendant l’écriture reste à enregistrer.
      setHistory((held) => held && (held === history ? markSaved(next) : { ...held, saved: next.present }));
      report('Enregistré dans avatars/cast.json');
    } catch (error) {
      report((error as Error).message);
    }
  }, [history, draft, report]);

  return {
    cast,
    member,
    dirty,
    choose: setChosen,
    /** Pendant le geste. */
    preview: (patch: Partial<Omit<CastMember, 'id'>>) => setDraft(patched(patch)),
    /** À la fin du geste. */
    settle: () => draft && commit(draft),
    change: (patch: Partial<Omit<CastMember, 'id'>>) => commit(patched(patch)),
    add,
    remove,
    save,
    undo: useCallback(() => (setDraft(null), setHistory((held) => held && undoHistory(held))), []),
    redo: useCallback(() => (setDraft(null), setHistory((held) => held && redoHistory(held))), []),
  };
}
