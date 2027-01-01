import FastNoiseLite from 'fastnoise-lite';
import { VALLEY } from '../../game/model/valley';
import { RIVER, RIVER_FORD } from '../layout';
import { remembered } from './remembered';
import { RIVER_COURSE, RIVER_COURSE_METERS } from './riverCourse';

const { seeds, maxHeight, bankRise, plateau, rims } = VALLEY.relief;
const noise = createNoise();
const warpNoise = createWarpNoise();

export type RiverHit = {
  dist: number;
  t: number;
  x: number;
  z: number;
};

export const sampleRiverHit = remembered((x: number, z: number): Readonly<RiverHit> => {
  let nearest = Number.POSITIVE_INFINITY;
  let at = 0;
  let share = 0;
  for (let i = 0; i < RIVER_COURSE.length - 1; i += 1) {
    const a = RIVER_COURSE[i]!;
    const b = RIVER_COURSE[i + 1]!;
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const u = Math.max(0, Math.min(1, ((x - a.x) * abx + (z - a.z) * abz) / (abx * abx + abz * abz)));
    const dx = x - a.x - abx * u;
    const dz = z - a.z - abz * u;
    const squared = dx * dx + dz * dz;
    if (squared >= nearest) continue;
    nearest = squared;
    at = i;
    share = u;
  }
  const a = RIVER_COURSE[at]!;
  const b = RIVER_COURSE[at + 1]!;
  const meters = RIVER_COURSE_METERS[at]! + (RIVER_COURSE_METERS[at + 1]! - RIVER_COURSE_METERS[at]!) * share;
  return {
    dist: Math.sqrt(nearest),
    t: meters / RIVER_COURSE_METERS[RIVER_COURSE_METERS.length - 1]!,
    x: a.x + (b.x - a.x) * share,
    z: a.z + (b.z - a.z) * share,
  };
});

/** 1 au milieu du gué, 0 dès que le lit retrouve sa profondeur. */
export function fordShare(hit: RiverHit): number {
  const along = Math.hypot(hit.x - RIVER_FORD.x, hit.z - RIVER_FORD.z);
  return 1 - smoothstep((along - RIVER_FORD.halfLength) / 1.2);
}

export function sampleRiverWaterHeight(x: number, z: number): number {
  return waterHeightAt(sampleRiverHit(x, z));
}

function waterHeightAt(hit: RiverHit): number {
  return RIVER.waterUpstream + (RIVER.waterDownstream - RIVER.waterUpstream) * hit.t;
}

export function sampleRiverTerrainWaterHeight(x: number, z: number): number {
  return terrainWaterHeightAt(sampleRiverHit(x, z));
}

function terrainWaterHeightAt(hit: RiverHit): number {
  return RIVER.terrainUpstream + (RIVER.terrainDownstream - RIVER.terrainUpstream) * hit.t;
}

export function sampleValleyElevation(x: number, z: number): number {
  const hit = sampleRiverHit(x, z);
  const water = waterHeightAt(hit);
  const terrainWater = terrainWaterHeightAt(hit);
  const bed = water - RIVER.depth + (RIVER.depth - RIVER_FORD.waterDepth) * fordShare(hit);
  const bankBed = terrainWater - RIVER.depth;
  const warp = warpNoise.GetNoise(x, z);
  const n = noise.GetNoise(x + warp * 3.2, z - warp * 2.8);
  const bankTop = terrainWater + bankRise + warp * 0.05;
  const slopeEnd = 5.15 + warp * 0.35;
  const land = meadowLand(x, z, hit, terrainWater, n, warp);
  const bankFoot = RIVER.waterHalfWidth + 0.65;
  let height: number;

  if (hit.dist < RIVER.waterHalfWidth) {
    height = bed + 0.04 * (hit.dist / RIVER.waterHalfWidth) ** 2;
  } else if (hit.dist < slopeEnd) {
    const bankT = smoothstep((hit.dist - RIVER.waterHalfWidth) / Math.max(0.8, slopeEnd - RIVER.waterHalfWidth));
    const bankHeight = bankBed + 0.04 + bankT * (bankTop - (bankBed + 0.04));
    if (hit.dist < bankFoot) {
      const rise = smoothstep((hit.dist - RIVER.waterHalfWidth) / 0.65);
      height = (bed + 0.04) * (1 - rise) + bankHeight * rise;
    } else {
      height = bankHeight;
    }
  } else {
    height = land;
  }

  const pad = villagePad(x, z, hit, warp);
  if (pad > 0) {
    height = height * (1 - pad) + (plateau.height + n * 0.008) * pad;
  }

  return Math.min(maxHeight, Math.max(0.18, height));
}

function meadowLand(
  x: number,
  z: number,
  hit: RiverHit,
  water: number,
  n: number,
  warp: number
): number {
  const inland = smoothstep((hit.dist - 7.2) / 9);
  const rim = rimRise(rims.west, -x) + rimRise(rims.east, x) + rimRise(rims.ends, Math.abs(z));
  return water + bankRise + warp * 0.04 + inland * (0.1 + n * 0.16 + rim);
}

function rimRise(rim: typeof rims.west, distance: number): number {
  return rim.rise * smoothstep((distance - rim.from) / rim.span);
}

function villagePad(x: number, z: number, hit: RiverHit, warp: number): number {
  if (hit.dist <= 4.85) return 0;

  const radius = Math.hypot(x, z);
  const pad = 1 - smoothstep((radius - plateau.radius + warp * 0.4) / plateau.fade);
  const riverEdge = smoothstep((hit.dist - 4.85) / 0.55);
  return pad * riverEdge;
}

function createNoise(): FastNoiseLite {
  const instance = new FastNoiseLite(seeds.roll);
  instance.SetNoiseType(FastNoiseLite.NoiseType.OpenSimplex2);
  instance.SetFractalType(FastNoiseLite.FractalType.FBm);
  instance.SetFrequency(0.036);
  instance.SetFractalOctaves(3);
  instance.SetFractalGain(0.45);
  return instance;
}

function createWarpNoise(): FastNoiseLite {
  const instance = new FastNoiseLite(seeds.warp);
  instance.SetNoiseType(FastNoiseLite.NoiseType.OpenSimplex2);
  instance.SetFractalType(FastNoiseLite.FractalType.FBm);
  instance.SetFrequency(0.048);
  instance.SetFractalOctaves(2);
  instance.SetFractalGain(0.42);
  return instance;
}

function smoothstep(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}
