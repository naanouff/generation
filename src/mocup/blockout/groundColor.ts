import FastNoiseLite from 'fastnoise-lite';
import { CAMP, PATHS } from '../layout';
import { PALETTE, type Rgb } from '../palette';
import { sampleRiverHit } from './valleyElevation';

const noise = createNoise();
const fineNoise = createFineNoise();
const warpNoise = createWarpNoise();
const patchNoise = createPatchNoise();
const RIVER_LANDING = { x: -5.4, z: 0.1 };
const LIGHT_GRASS: Rgb = [0.40, 0.50, 0.16];

export function sampleGroundColor(x: number, z: number): Rgb {
  const hit = sampleRiverHit(x, z);
  const warp = warpNoise.GetNoise(x, z);
  const fine = fineNoise.GetNoise(x, z);
  let color = meadowColor(x, z);

  const bank = bankMask(hit.dist, warp, fine);
  color = mix(color, bankColor(x, z), bank);

  const village = villageMask(x, z, hit.dist, warp, fine);
  color = mix(color, earthColor(x, z), village);

  const path = pathMask(x, z, warp, fine);
  color = mix(color, pathColor(x, z), path);

  return color;
}

function meadowColor(x: number, z: number): Rgb {
  const macro = noise.GetNoise(x, z);
  const patch = patchNoise.GetNoise(x, z);
  const fine = fineNoise.GetNoise(x + 4, z - 2);
  let color: Rgb = [...PALETTE.grass];
  const darkPatch = tache(patch, -0.04, 0.07);
  const lightPatch = tache(fine, 0.08, 0.07);
  color = mix(color, PALETTE.grassDark, darkPatch);
  color = mix(color, LIGHT_GRASS, lightPatch * (1 - darkPatch));
  color = mix(color, mix(PALETTE.grass, PALETTE.grassDark, 0.35), 0.22 * Math.max(0, -macro));
  return color;
}

function bankColor(x: number, z: number): Rgb {
  const fine = fineNoise.GetNoise(x + 8, z - 5);
  const stain = tache(patchNoise.GetNoise(x + 3, z + 1), 0.04, 0.12);
  return mix(mix(PALETTE.sand, PALETTE.earth, 0.28 + 0.22 * fine), PALETTE.earth, 0.35 * stain);
}

function earthColor(x: number, z: number): Rgb {
  const fine = fineNoise.GetNoise(x - 3, z + 4);
  const stain = tache(patchNoise.GetNoise(x - 1, z + 2), 0.06, 0.12);
  const mottled = mix(PALETTE.earth, PALETTE.dirt, 0.10 + 0.16 * fine);
  return mix(mix(mottled, PALETTE.sand, 0.08 * Math.max(0, fine)), PALETTE.dirt, 0.28 * stain);
}

function pathColor(x: number, z: number): Rgb {
  const fine = fineNoise.GetNoise(x + 2, z - 1);
  const stain = tache(patchNoise.GetNoise(x + 1.4, z - 0.6), -0.04, 0.14);
  return mix(PALETTE.earth, PALETTE.dirt, 0.56 + 0.18 * stain + 0.08 * fine);
}

function bankMask(dist: number, warp: number, fine: number): number {
  const edge = 2.92 + warp * 0.62 + fine * 0.34;
  const ribbon = 1 - smoothstep((dist - edge) / 0.12);
  const grassBite = dist > 2.35 ? smoothstep((fine - 0.18) / 0.28) * 0.55 : 0;
  return ribbon * (1 - grassBite);
}

function villageMask(x: number, z: number, riverDist: number, warp: number, fine: number): number {
  const bite = warp * 0.62 + fine * 0.42;
  const fire = lobe(x, z, CAMP.fire.x, CAMP.fire.z, 3.35, bite);
  let worn = fire;
  for (const shelter of CAMP.shelters) {
    worn = Math.max(worn, lobe(x, z, shelter.x, shelter.z, 2.25, bite));
  }
  worn = Math.max(worn, lobe(x, z, CAMP.woodStock.x, CAMP.woodStock.z, 1.65, bite));
  worn = Math.max(worn, lobe(x, z, CAMP.foodStock.x, CAMP.foodStock.z, 1.65, bite));
  worn = Math.max(worn, lobe(x, z, RIVER_LANDING.x, RIVER_LANDING.z, 1.85, bite));
  const awayFromBank = smoothstep((riverDist - 3.45) / 0.7);
  const grassTache = tache(patchNoise.GetNoise(x + 6, z - 4), -0.16, 0.11);
  const fireCore = 1 - smoothstep((Math.hypot(x, z) - 1.15) / 0.55);
  return worn * awayFromBank * (1 - grassTache * (1 - fireCore) * 0.94);
}

function lobe(x: number, z: number, cx: number, cz: number, radius: number, bite: number): number {
  const dist = Math.hypot(x - cx, z - cz) + bite;
  return 1 - smoothstep((dist - radius) / 0.7);
}

function pathMask(x: number, z: number, warp: number, fine: number): number {
  let nearest = Number.POSITIVE_INFINITY;
  for (const path of PATHS) {
    nearest = Math.min(nearest, distanceToPolyline(x, z, path));
  }
  const width = 0.42 + 0.30 * fireWear(x, z) + 0.16 * doorWear(x, z) + warp * 0.10 + fine * 0.16;
  const ribbon = 1 - smoothstep((nearest - width) / 0.10);
  const stain = 0.78 + 0.22 * tache(patchNoise.GetNoise(x * 1.15, z * 1.15), -0.08, 0.15);
  return ribbon * stain;
}

function fireWear(x: number, z: number): number {
  return 1 - smoothstep((Math.hypot(x - CAMP.fire.x, z - CAMP.fire.z) - 0.7) / 3.1);
}

function doorWear(x: number, z: number): number {
  let nearest = Number.POSITIVE_INFINITY;
  for (const shelter of CAMP.shelters) {
    nearest = Math.min(nearest, Math.hypot(x - shelter.x, z - shelter.z));
  }
  nearest = Math.min(nearest, Math.hypot(x - CAMP.woodStock.x, z - CAMP.woodStock.z));
  nearest = Math.min(nearest, Math.hypot(x - CAMP.foodStock.x, z - CAMP.foodStock.z));
  nearest = Math.min(nearest, Math.hypot(x - RIVER_LANDING.x, z - RIVER_LANDING.z));
  return 1 - smoothstep((nearest - 0.35) / 1.15);
}

function tache(value: number, threshold: number, softness: number): number {
  return smoothstep((value - threshold) / Math.max(softness, 1e-5));
}

function distanceToPolyline(
  x: number,
  z: number,
  points: readonly { x: number; z: number }[]
): number {
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    if (!a || !b) continue;
    best = Math.min(best, distanceToSegment(x, z, a.x, a.z, b.x, b.z));
  }
  return best;
}

function distanceToSegment(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const lengthSq = abx * abx + abz * abz;
  const t = lengthSq === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lengthSq));
  return Math.hypot(px - (ax + abx * t), pz - (az + abz * t));
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  const u = Math.max(0, Math.min(1, t));
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}

function createWarpNoise(): FastNoiseLite {
  const instance = new FastNoiseLite(29);
  instance.SetNoiseType(FastNoiseLite.NoiseType.OpenSimplex2);
  instance.SetFractalType(FastNoiseLite.FractalType.FBm);
  instance.SetFrequency(0.11);
  instance.SetFractalOctaves(3);
  instance.SetFractalGain(0.48);
  return instance;
}

function createNoise(): FastNoiseLite {
  const instance = new FastNoiseLite(23);
  instance.SetNoiseType(FastNoiseLite.NoiseType.OpenSimplex2);
  instance.SetFractalType(FastNoiseLite.FractalType.FBm);
  instance.SetFrequency(0.055);
  instance.SetFractalOctaves(3);
  instance.SetFractalGain(0.46);
  return instance;
}

function createFineNoise(): FastNoiseLite {
  const instance = new FastNoiseLite(41);
  instance.SetNoiseType(FastNoiseLite.NoiseType.OpenSimplex2);
  instance.SetFractalType(FastNoiseLite.FractalType.FBm);
  instance.SetFrequency(0.27);
  instance.SetFractalOctaves(3);
  instance.SetFractalGain(0.5);
  return instance;
}

function createPatchNoise(): FastNoiseLite {
  const instance = new FastNoiseLite(53);
  instance.SetNoiseType(FastNoiseLite.NoiseType.OpenSimplex2);
  instance.SetFractalType(FastNoiseLite.FractalType.FBm);
  instance.SetFrequency(0.82);
  instance.SetFractalOctaves(2);
  instance.SetFractalGain(0.5);
  return instance;
}

function smoothstep(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}
