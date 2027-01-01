import { PALETTE, type Rgb } from '../palette';
import { sampleRiverWaterHeight, sampleValleyElevation } from './valleyElevation';
import { grassyGroundLook } from './valleyGroundLook';

const LIGHT_GRASS: Rgb = [0.40, 0.50, 0.16];
const SHORT_GRASS = 0.14;
const TALL_GRASS = 0.48;
const COVER_MIN = 0.35;

/** Le brin qui pousse en ce point, s’il y en a un : sa hauteur et sa couleur, celle du sol. */
export function grassAt(x: number, z: number): { height: number; color: Rgb } | null {
  const color = dryGroundLook(x, z);
  const cover = color ? coverOf(color) : 0;
  return color && cover >= COVER_MIN ? { height: cover * mix(SHORT_GRASS, TALL_GRASS, darknessOf(color)), color } : null;
}

export function grassReliefHeight(x: number, z: number): number {
  return grassAt(x, z)?.height ?? 0;
}

export function grassCover(x: number, z: number): number {
  const color = dryGroundLook(x, z);
  return color ? coverOf(color) : 0;
}

function dryGroundLook(x: number, z: number): Rgb | null {
  return sampleValleyElevation(x, z) < sampleRiverWaterHeight(x, z) + 0.04 ? null : grassyGroundLook(x, z);
}

function coverOf(color: Rgb): number {
  if (color[0] >= color[1]) return 0;
  const grassy = color[1] - Math.max(color[0], color[2]);
  return clamp(grassy / 0.08, 0, 1);
}

function darknessOf(color: Rgb): number {
  const lum = luminance(color);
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
