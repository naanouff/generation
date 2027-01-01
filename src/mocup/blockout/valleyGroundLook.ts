import { RIVER } from '../layout';
import { PALETTE, type Rgb } from '../palette';
import { groundWearBlocksGrass, onGrassFreeSpot, sampleGroundWear } from './groundWear';
import { sampleRiverHit, sampleRiverWaterHeight } from './valleyElevation';

/** Usure en dessous de laquelle l’herbe cache encore la terre. */
const FAINTEST_PATH = 0.16;
const LIGHT_GRASS: Rgb = [0.40, 0.50, 0.16];

export function sampleValleyGroundLook(x: number, z: number): Rgb {
  return groundLook(x, z, valleyGroundMasks(x, z));
}

function groundLook(x: number, z: number, masks: ValleyGroundMasks): Rgb {
  const macro = valleyFbm(x * 0.055, z * 0.055);
  let color: Rgb = [...PALETTE.grass];
  color = mix(color, PALETTE.grassDark, masks.darkTache);
  color = mix(color, LIGHT_GRASS, masks.lightTache * (1 - masks.darkTache));
  color = mix(color, mix(PALETTE.grass, PALETTE.grassDark, 0.35), 0.22 * Math.max(-macro, 0));

  const bankStain = tache(valleyFbm((x + 3) * 0.82, (z + 1) * 0.82), 0.04, 0.12);
  let bankColor = mix(
    PALETTE.sand,
    PALETTE.earth,
    0.28 + 0.22 * valleyFbm((x + 8) * 0.27, (z - 5) * 0.27)
  );
  bankColor = mix(bankColor, PALETTE.earth, 0.35 * bankStain);
  color = mix(color, bankColor, masks.bank);

  const pathColor = mix(
    PALETTE.earth,
    PALETTE.dirt,
    0.56 +
      0.18 * tache(valleyFbm((x + 1.4) * 0.82, (z - 0.6) * 0.82), -0.04, 0.14) +
      0.08 * valleyFbm((x + 2) * 0.27, (z - 1) * 0.27)
  );
  return mix(color, pathColor, masks.path);
}

export function sampleValleyGroundWetLook(x: number, y: number, z: number): Rgb {
  const color = sampleValleyGroundLook(x, z);
  const wet = valleyWetEarth(x, y, z);
  const wetEarth: Rgb = [
    color[0] * 0.28 * 0.55 + 0.14 * 0.45,
    color[1] * 0.3 * 0.55 + 0.11 * 0.45,
    color[2] * 0.26 * 0.55 + 0.07 * 0.45,
  ];
  return mix(color, wetEarth, wet);
}

function valleyWetEarth(x: number, y: number, z: number): number {
  const water = sampleRiverWaterHeight(x, z);
  const near = 1 - smoothstepRange(4.85, 5.35, sampleRiverHit(x, z).dist);
  const below = 1 - smoothstepRange(water - 0.015, water + 0.055, y);
  return near * below;
}

/** La couleur du sol là où l’herbe peut pousser, ailleurs rien. Le calcul est long : il ne se fait qu’une fois par brin. */
export function grassyGroundLook(x: number, z: number): Rgb | null {
  const masks = valleyGroundMasks(x, z);
  if (masks.path > 0.12 || masks.bank > 0.22 || groundWearBlocksGrass(x, z)) return null;
  return groundLook(x, z, masks);
}

export function valleyGroundHoldsPuddle(x: number, z: number): boolean {
  const riverDist = sampleRiverHit(x, z).dist;
  if (riverDist < RIVER.waterHalfWidth + 0.35) return false;
  if (riverDist > RIVER.bankHalfWidth && sampleGroundWear(x, z) < FAINTEST_PATH) return false;
  if (onGrassFreeSpot(x, z)) return false;
  const masks = valleyGroundMasks(x, z);
  const bareEarth = masks.path > 0.5 || masks.bank > 0.5;
  if (!bareEarth) return false;
  const color = sampleValleyGroundLook(x, z);
  return color[0] >= color[1];
}

type ValleyGroundMasks = {
  darkTache: number;
  lightTache: number;
  bank: number;
  path: number;
};

function valleyGroundMasks(x: number, z: number): ValleyGroundMasks {
  const warp = valleyFbm(x * 0.11, z * 0.11);
  const fine = valleyFbm(x * 0.27, z * 0.27);
  const patch = valleyFbm(x * 0.82, z * 0.82);
  const riverDist = sampleRiverHit(x, z).dist;

  const bankEdge = 2.92 + warp * 0.62 + fine * 0.34;
  let bank = 1 - smoothstepRange(bankEdge, bankEdge + 0.12, riverDist);
  const grassBite = riverDist > 2.35 ? smoothstepRange(0.18, 0.46, fine) * 0.55 : 0;
  bank *= 1 - grassBite;

  const ribbon = smoothstepRange(FAINTEST_PATH, 0.28, sampleGroundWear(x, z));
  const pathStain = 0.78 + 0.22 * tache(valleyFbm(x * 0.53, z * 0.53), -0.08, 0.15);

  return {
    darkTache: tache(patch, -0.04, 0.07),
    lightTache: tache(valleyFbm((x + 4) * 0.27, (z - 2) * 0.27), 0.08, 0.07),
    bank,
    path: ribbon * pathStain,
  };
}

function valleyFbm(x: number, z: number): number {
  let value = 0;
  let amplitude = 0.5;
  let qx = x;
  let qz = z;
  for (let i = 0; i < 3; i += 1) {
    value += amplitude * valleyNoise(qx, qz);
    qx *= 2.03;
    qz *= 2.03;
    amplitude *= 0.5;
  }
  return value * 2 - 1;
}

function valleyNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = valleyHash(ix, iz);
  const b = valleyHash(ix + 1, iz);
  const c = valleyHash(ix, iz + 1);
  const d = valleyHash(ix + 1, iz + 1);
  return mix1(mix1(a, b, ux), mix1(c, d, ux), uz);
}

function valleyHash(x: number, z: number): number {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return value - Math.floor(value);
}

function tache(value: number, threshold: number, softness: number): number {
  return smoothstepRange(threshold, threshold + softness, value);
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  const u = Math.max(0, Math.min(1, t));
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}

function mix1(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstepRange(edge0: number, edge1: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - edge0) / Math.max(edge1 - edge0, 1e-5)));
  return t * t * (3 - 2 * t);
}
