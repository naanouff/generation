import type { InhabitantBody, InhabitantDress } from '../mocup/layout';

/** Une seule tenue à la fois : celles du jeu sont d’un seul tenant. */
export const OUTFITS = ['bare', 'winter', 'summer', 'travel'] as const;
export type Outfit = (typeof OUTFITS)[number];

/** Qui montre les habits de voyage : un corps à part de même forme, ou le personnage lui-même. */
const TRAVELLERS: Partial<Record<InhabitantBody, InhabitantBody>> = {
  'corps-f-adulte': 'corps-f-passante',
  'corps-h-adulte': 'corps-h-passant',
  'corps-awa': 'corps-awa',
  'corps-tor': 'corps-tor',
};

/** Les tenues taillées pour ce corps. La tunique des enfants sert toute l’année. */
export function outfitsOf(body: InhabitantBody): readonly Outfit[] {
  if (body.endsWith('-enfant')) return ['bare', 'winter'];
  return TRAVELLERS[body] ? OUTFITS : ['bare', 'winter', 'summer'];
}

/** Le corps et l’habit du jeu qui montrent cette tenue. Une tenue que ce corps n’a pas laisse le corps nu. */
export function wornAs(body: InhabitantBody, outfit: Outfit): { body: InhabitantBody; dress: InhabitantDress } {
  if (outfit === 'bare' || !outfitsOf(body).includes(outfit)) return { body, dress: 'everyday' };
  if (outfit === 'travel') {
    const traveller = TRAVELLERS[body]!;
    return { body: traveller, dress: traveller === body ? 'travel' : 'everyday' };
  }
  return { body, dress: outfit };
}
