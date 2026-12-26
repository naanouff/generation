import { PALETTE, type Rgb } from '../palette';
import { sampleRiverWaterHeight, sampleValleyElevation } from './valleyElevation';
import { sampleValleyGroundLook, valleyGroundBlocksGrass } from './valleyGroundLook';

const LIGHT_GRASS: Rgb = [0.40, 0.50, 0.16];
const SHORT_GRASS = 0.14;
const TALL_GRASS = 0.48;
const COVER_MIN = 0.35;

export function grassReliefHeight(x: number, z: number): number {
  const cover = grassCover(x, z);
  if (cover < COVER_MIN) return 0;
  return cover * mix(SHORT_GRASS, TALL_GRASS, grassDarkness(x, z));
}

export function grassCover(x: number, z: number): number {
  if (sampleValleyElevation(x, z) < sampleRiverWaterHeight(x, z) + 0.04) return 0;
  if (valleyGroundBlocksGrass(x, z)) return 0;
  const color = sampleValleyGroundLook(x, z);
  if (color[0] >= color[1]) return 0;
  const grassy = color[1] - Math.max(color[0], color[2]);
  return clamp(grassy / 0.08, 0, 1);
}

export function grassDarkness(x: number, z: number): number {
  const lum = luminance(sampleValleyGroundLook(x, z));
  const dark = luminance(PALETTE.grassDark);
  const light = luminance(LIGHT_GRASS);
  return clamp((light - lum) / Math.max(light - dark, 1e-5), 0, 1);
}

function luminance(color: Rgb): number {
  return 0.2126 * color[0] + 0.7152 * color[1] + 0.0722 * color[2];
}

function mix(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
