import { structureDef } from '../../game/model/structures';

const RISE_MS = 700;
/** Dépassement du ressort : l’ouvrage grossit un peu trop, puis se pose. */
const SPRING = 1.9;

/** Un atelier offert surgit du sol. Ceux d’une partie qu’on rouvre sont déjà debout. */
export type GiftReveal = {
  /** Un ouvrage est encore en train de surgir. */
  rising: (now: number) => boolean;
  share: (id: string, kind: string, now: number) => number;
  /** L’ouvrage n’est plus là : une nouvelle partie pourra le revoir surgir. */
  forget: (id: string) => void;
  settle: () => void;
};

export function createGiftReveal(): GiftReveal {
  const seen = new Map<string, number>();
  let settled = false;
  return {
    rising: (now) => [...seen.values()].some((since) => now - since < RISE_MS),
    share(id, kind, now) {
      const contract = structureDef(kind)?.constructible;
      if (!contract?.gift && !contract?.fromChoice) return 1;
      const since = seen.get(id) ?? (settled ? now : -Infinity);
      seen.set(id, since);
      return riseAt((now - since) / RISE_MS);
    },
    forget(id) {
      seen.delete(id);
    },
    settle() {
      settled = true;
    },
  };
}

export function riseAt(progress: number): number {
  if (progress >= 1) return 1;
  if (progress <= 0) return 0;
  const left = progress - 1;
  return 1 + (SPRING + 1) * left ** 3 + SPRING * left ** 2;
}
