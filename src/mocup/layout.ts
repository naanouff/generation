export type InhabitantRole = 'gatherer' | 'woodcarrier' | 'firekeeper' | 'hunter' | 'child';

export type InhabitantBody =
  | 'corps-h-adulte'
  | 'corps-f-adulte'
  | 'corps-h-adolescent'
  | 'corps-f-adolescente'
  | 'corps-h-enfant'
  | 'corps-f-enfant';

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

export type TreeLayout = {
  x: number;
  z: number;
  scale: number;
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
  inhabitants: [
    { role: 'firekeeper', body: 'corps-f-adulte', x: 0.9, z: 0.7, yaw: 3.4, cloth: [0.72, 0.38, 0.22] },
    { role: 'woodcarrier', body: 'corps-h-adolescent', x: -2.1, z: 1.6, yaw: 0.8, cloth: [0.28, 0.42, 0.62] },
    { role: 'gatherer', body: 'corps-f-adolescente', x: 2.4, z: 1.8, yaw: -0.6, cloth: [0.78, 0.62, 0.24] },
    { role: 'hunter', body: 'corps-h-adulte', x: -3.4, z: -0.6, yaw: 1.2, cloth: [0.42, 0.5, 0.28] },
    { role: 'child', body: 'corps-h-enfant', x: 1.6, z: -1.1, yaw: 2.2, cloth: [0.7, 0.32, 0.38] },
    { role: 'child', body: 'corps-f-enfant', x: 2.35, z: -1.55, yaw: 2.6, cloth: [0.62, 0.42, 0.28] },
  ] as InhabitantLayout[],
} as const;

export const TREES: TreeLayout[] = [
  { x: -22, z: -10, scale: 1.1 },
  { x: -24, z: 2, scale: 1.25 },
  { x: -18, z: 14, scale: 1.05 },
  { x: 15, z: -12, scale: 1.15 },
  { x: 22, z: 2, scale: 1.3 },
  { x: 14, z: 26, scale: 1.0 },
  { x: -18, z: -16, scale: 0.95 },
  { x: 7, z: -17, scale: 1.1 },
  { x: -26, z: -4, scale: 1.2 },
  { x: 22, z: 8, scale: 1.15 },
  { x: -20, z: 24, scale: 1.0 },
  { x: -16, z: 26, scale: 1.05 },
];

export const ROCKS = [
  { x: -2.8, z: 6.4, sx: 1.4, sy: 0.7, sz: 1.1 },
  { x: 7.2, z: -5.8, sx: 1.1, sy: 0.55, sz: 1.3 },
  { x: -22, z: 8, sx: 1.8, sy: 0.9, sz: 1.4 },
  { x: 16, z: -7, sx: 1.5, sy: 0.8, sz: 1.2 },
] as const;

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

export const RIVER_SPLINE = [
  { x: -10, z: -36 },
  { x: -13, z: -22 },
  { x: -11, z: -10 },
  { x: -9, z: 0 },
  { x: -11, z: 12 },
  { x: -7, z: 24 },
  { x: -3, z: 36 },
] as const;

export const PATHS = [
  [
    { x: -1.2, z: -0.6 },
    { x: -2.6, z: -1.5 },
    { x: -4.2, z: -2.4 },
  ],
  [
    { x: 1.2, z: -0.5 },
    { x: 2.8, z: -1.2 },
    { x: 4.6, z: -1.8 },
  ],
  [
    { x: 0.4, z: 1.3 },
    { x: 0.9, z: 2.8 },
    { x: 1.4, z: 4.4 },
  ],
  [
    { x: -1.15, z: 0.95 },
    { x: -1.3, z: 1.1 },
    { x: -2.6, z: 2.2 },
  ],
  [
    { x: 1.15, z: 0.95 },
    { x: 1.9, z: 1.6 },
    { x: 2.8, z: 2.4 },
  ],
  [
    { x: -1.4, z: 0.15 },
    { x: -3.4, z: 0.2 },
    { x: -5.4, z: 0.1 },
  ],
] as const;
