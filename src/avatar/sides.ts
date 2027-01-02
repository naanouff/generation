/** Les deux côtés du corps : ceux du personnage, pas ceux de l’image. */
export const SIDES = ['left', 'right'] as const;
export type Side = (typeof SIDES)[number];
