export type Rgb = readonly [number, number, number];

export const PALETTE = {
  grass: [0.28, 0.40, 0.12] as Rgb,
  grassDark: [0.16, 0.26, 0.07] as Rgb,
  earth: [0.48, 0.33, 0.17] as Rgb,
  dirt: [0.26, 0.16, 0.08] as Rgb,
  sand: [0.52, 0.40, 0.22] as Rgb,
  sky: [0.62, 0.82, 0.94] as Rgb,
  fire: [1.0, 0.46, 0.12] as Rgb,
  water: [0.28, 0.62, 0.82] as Rgb,
  bark: [0.42, 0.28, 0.16] as Rgb,
  foliage: [0.24, 0.46, 0.16] as Rgb,
  stone: [0.62, 0.62, 0.58] as Rgb,
  hide: [0.72, 0.52, 0.32] as Rgb,
  thatch: [0.7, 0.56, 0.28] as Rgb,
  wood: [0.48, 0.32, 0.18] as Rgb,
  skin: [0.86, 0.66, 0.48] as Rgb,
} as const;
