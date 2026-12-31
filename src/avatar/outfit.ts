import type { InhabitantBody, InhabitantDress } from '../mocup/layout';

/** Une seule tenue à la fois : celles du jeu sont d’un seul tenant. */
export const OUTFITS = ['bare', 'winter', 'summer', 'travel'] as const;
export type Outfit = (typeof OUTFITS)[number];

/** Les habits de voyage sont ceux d’un corps à part, de même forme. */
const TRAVELLERS: Partial<Record<InhabitantBody, InhabitantBody>> = {
  'corps-f-adulte': 'corps-f-passante',
  'corps-h-adulte': 'corps-h-passant',
};

/** Les tenues taillées pour ce corps. La tunique des enfants sert toute l’année. */
export function outfitsOf(body: InhabitantBody): readonly Outfit[] {
  if (body.endsWith('-enfant')) return ['bare', 'winter'];
  return TRAVELLERS[body] ? OUTFITS : ['bare', 'winter', 'summer'];
}

/** Le corps et l’habit du jeu qui montrent cette tenue. Une tenue que ce corps n’a pas laisse le corps nu. */
export function wornAs(body: InhabitantBody, outfit: Outfit): { body: InhabitantBody; dress: InhabitantDress } {
  if (outfit === 'bare' || !outfitsOf(body).includes(outfit)) return { body, dress: 'everyday' };
  if (outfit === 'travel') return { body: TRAVELLERS[body]!, dress: 'everyday' };
  return { body, dress: outfit };
}
