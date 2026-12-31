/**
 * Ce qui distingue une personne d’une autre du même corps. Tout à zéro, c’est le corps tel que l’auteur l’a peint.
 * C’est ce que règle le studio d’avatar.
 */
export type Avatar = {
  /** De -1, peau très claire, à 1, peau très foncée. */
  readonly skin: number;
  /** De -1, cheveux noirs, à 1, cheveux blonds. */
  readonly hair: number;
  /** De 0 à 1, roux. */
  readonly red: number;
  /** De -1, yeux très foncés, à 1, yeux bleus, en passant par le noisette et le vert. À 0, ceux du modèle. */
  readonly eyes: number;
  /** De -1 à 1 : la taille varie un peu autour de celle du corps, qui garde celle de son âge. */
  readonly stature: number;
};

export const PLAIN_AVATAR: Avatar = { skin: 0, hair: 0, red: 0, eyes: 0, stature: 0 };
export const LOWEST_AVATAR: Avatar = { skin: -1, hair: -1, red: 0, eyes: -1, stature: -1 };
export const TRAITS = Object.keys(PLAIN_AVATAR) as (keyof Avatar)[];
