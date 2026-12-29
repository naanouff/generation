export type InhabitantRole = 'gatherer' | 'woodcarrier' | 'firekeeper' | 'hunter' | 'child';

export const INHABITANT_BODIES = [
  'corps-h-adulte',
  'corps-f-adulte',
  'corps-h-adolescent',
  'corps-f-adolescente',
  'corps-h-enfant',
  'corps-f-enfant',
] as const;

export type InhabitantBody = (typeof INHABITANT_BODIES)[number];

export type ShelterLayout = {
  x: number;
  z: number;
  yaw: number;
};

export type InhabitantLayout = {
  role: InhabitantRole;
  body: InhabitantBody;
  x: number;
  z: number;
  yaw: number;
  cloth: readonly [number, number, number];
};

export const CAMP = {
  fire: { x: 0, z: 0 },
  shelters: [
    { x: -4.2, z: -2.4, yaw: 0.4 },
    { x: 4.6, z: -1.8, yaw: -0.5 },
    { x: 1.4, z: 4.4, yaw: 2.6 },
  ] as ShelterLayout[],
  woodStock: { x: -2.6, z: 2.2 },
  foodStock: { x: 2.8, z: 2.4 },
  stoneStock: { x: 0.2, z: 3.4 },
  waterStock: { x: 4.9, z: 3.6 },
  inhabitants: [
    { role: 'firekeeper', body: 'corps-f-adulte', x: 1.1, z: 1.0, yaw: 3.4, cloth: [0.72, 0.38, 0.22] },
    { role: 'hunter', body: 'corps-h-adulte', x: -2.9, z: -0.05, yaw: 1.2, cloth: [0.42, 0.5, 0.28] },
  ] as InhabitantLayout[],
} as const;

export const RIVER = {
  carveWidth: 4.4,
  waterHalfWidth: 2.05,
  bankHalfWidth: 4.6,
  depth: 0.32,
  terrainUpstream: 2.78,
  terrainDownstream: 2.42,
  waterUpstream: 2.28,
  waterDownstream: 1.92,
} as const;

/** Haut-fond où l’on traverse à pied, face à la forêt de l’autre rive. */
export const RIVER_FORD = { x: -9.8, z: -4, halfLength: 1.5, waterDepth: 0.09 } as const;

export const RIVER_SPLINE = [
  { x: -10, z: -36 },
  { x: -13, z: -22 },
  { x: -11, z: -10 },
  { x: -9, z: 0 },
  { x: -11, z: 12 },
  { x: -7, z: 24 },
  { x: -3, z: 36 },
] as const;
