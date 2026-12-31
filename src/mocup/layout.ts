import { VALLEY } from '../game/model/valley';

export type InhabitantRole = 'gatherer' | 'woodcarrier' | 'firekeeper' | 'hunter' | 'child';

export const INHABITANT_BODIES = [
  'corps-h-adulte',
  'corps-f-adulte',
  'corps-h-adolescent',
  'corps-f-adolescente',
  'corps-h-enfant',
  'corps-f-enfant',
  'corps-h-ancien',
  'corps-f-ancienne',
  'corps-h-passant',
  'corps-f-passante',
  // Awa et Tor, faits d’après leur gros plan.
  'corps-awa',
  'corps-tor',
] as const;

export type InhabitantBody = (typeof INHABITANT_BODIES)[number];

/** Ce qu’on porte : ses habits de tous les jours, une tenue de peau, chaude ou légère, ou des habits de voyage. */
export type InhabitantDress = 'everyday' | 'winter' | 'summer' | 'travel';

export type InhabitantLayout = {
  role: InhabitantRole;
  body: InhabitantBody;
  x: number;
  z: number;
  yaw: number;
  cloth: readonly [number, number, number];
};

export const CAMP = {
  ...VALLEY.camp,
  shelters: VALLEY.camp.huts,
  inhabitants: [
    { role: 'firekeeper', body: 'corps-f-adulte', x: 1.1, z: 1.0, yaw: 3.4, cloth: [0.72, 0.38, 0.22] },
    { role: 'hunter', body: 'corps-h-adulte', x: -2.9, z: -0.05, yaw: 1.2, cloth: [0.42, 0.5, 0.28] },
  ] as InhabitantLayout[],
};

export const RIVER = VALLEY.river;
export const RIVER_FORD = VALLEY.ford;
export const RIVER_SPLINE = VALLEY.river.course;
