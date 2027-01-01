import type { InhabitantBody } from '../mocup/layout';

export const HAIRCUTS = ['cheveux-queue', 'cheveux-bataille'] as const;
export type Haircut = (typeof HAIRCUTS)[number];
export const BEARDS = ['barbe-courte'] as const;
export type Beard = (typeof BEARDS)[number];

/** La coiffure d’une personne. Sans coupe, on voit le crâne rasé. `stubble` : la barbe de trois jours, de 0 à 1. */
export type Hairdo = { readonly cut: Haircut | null; readonly beard: Beard | null; readonly stubble: number };

export const SHAVED: Hairdo = { cut: null, beard: null, stubble: 0 };

const USUAL: Readonly<Record<'woman' | 'man', Hairdo>> = {
  woman: { ...SHAVED, cut: 'cheveux-queue' },
  man: { ...SHAVED, cut: 'cheveux-bataille' },
};

/** Vrai pour le corps d’un homme : lui seul porte une barbe. */
export function mayGrowBeard(body: InhabitantBody): boolean {
  return body === 'corps-tor' || body.startsWith('corps-h-');
}

/** La coiffure d’une fiche qui n’en choisit pas. */
export function usualHairdo(body: InhabitantBody): Hairdo {
  return USUAL[mayGrowBeard(body) ? 'man' : 'woman'];
}
