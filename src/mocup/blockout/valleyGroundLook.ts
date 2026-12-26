import { CAMP, PATHS, RIVER } from '../layout';
import { PALETTE, type Rgb } from '../palette';
import { sampleRiverHit, sampleRiverWaterHeight } from './valleyElevation';

const LIGHT_GRASS: Rgb = [0.40, 0.50, 0.16];
const RIVER_LANDING = { x: -5.4, z: 0.1 };

export function sampleValleyGroundLook(x: number, z: number): Rgb {
  const masks = valleyGroundMasks(x, z);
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

  const earthFine = valleyFbm((x - 3) * 0.27, (z + 4) * 0.27);
  let earthColor = mix(PALETTE.earth, PALETTE.dirt, 0.10 + 0.16 * earthFine);
  earthColor = mix(earthColor, PALETTE.sand, 0.08 * Math.max(earthFine, 0));
  earthColor = mix(earthColor, PALETTE.dirt, 0.28 * masks.earthStain);
  color = mix(color, earthColor, masks.village);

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

export function valleyGroundBlocksGrass(x: number, z: number): boolean {
  const masks = valleyGroundMasks(x, z);
  return masks.clearing > 0.02 || masks.path > 0.12 || masks.bank > 0.22 || inCampPad(x, z);
}

export function valleyGroundHoldsPuddle(x: number, z: number): boolean {
  if (sampleRiverHit(x, z).dist < RIVER.waterHalfWidth + 0.35) return false;
  if (Math.hypot(x - CAMP.fire.x, z - CAMP.fire.z) < 1.45) return false;
  for (const shelter of CAMP.shelters) {
    if (Math.hypot(x - shelter.x, z - shelter.z) < 1.7) return false;
  }
  const masks = valleyGroundMasks(x, z);
  const bareEarth = masks.village > 0.42 || masks.path > 0.5 || masks.bank > 0.5;
  if (!bareEarth) return false;
  const color = sampleValleyGroundLook(x, z);
  return color[0] >= color[1];
}

function inCampPad(x: number, z: number): boolean {
  if (lobe(x, z, CAMP.fire.x, CAMP.fire.z, 6.15, 0) > 0.04) return true;
  for (const shelter of CAMP.shelters) {
    if (lobe(x, z, shelter.x, shelter.z, 3.25, 0) > 0.04) return true;
  }
  if (lobe(x, z, CAMP.woodStock.x, CAMP.woodStock.z, 2.45, 0) > 0.04) return true;
  if (lobe(x, z, CAMP.foodStock.x, CAMP.foodStock.z, 2.45, 0) > 0.04) return true;
  return lobe(x, z, RIVER_LANDING.x, RIVER_LANDING.z, 2.7, 0) > 0.04;
}

type ValleyGroundMasks = {
  darkTache: number;
  lightTache: number;
  bank: number;
  village: number;
  path: number;
  earthStain: number;
  clearing: number;
};

function valleyGroundMasks(x: number, z: number): ValleyGroundMasks {
  const warp = valleyFbm(x * 0.11, z * 0.11);
  const fine = valleyFbm(x * 0.27, z * 0.27);
  const patch = valleyFbm(x * 0.82, z * 0.82);
  const patchB = valleyFbm((x + 6) * 0.82, (z - 4) * 0.82);
  const riverDist = sampleRiverHit(x, z).dist;

  const bankEdge = 2.92 + warp * 0.62 + fine * 0.34;
  let bank = 1 - smoothstepRange(bankEdge, bankEdge + 0.12, riverDist);
  const grassBite = riverDist > 2.35 ? smoothstepRange(0.18, 0.46, fine) * 0.55 : 0;
  bank *= 1 - grassBite;

  const bite = warp * 0.62 + fine * 0.42;
  let worn = lobe(x, z, CAMP.fire.x, CAMP.fire.z, 3.35, bite);
  for (const shelter of CAMP.shelters) {
    worn = Math.max(worn, lobe(x, z, shelter.x, shelter.z, 2.25, bite));
  }
  worn = Math.max(worn, lobe(x, z, CAMP.woodStock.x, CAMP.woodStock.z, 1.65, bite));
  worn = Math.max(worn, lobe(x, z, CAMP.foodStock.x, CAMP.foodStock.z, 1.65, bite));
  worn = Math.max(worn, lobe(x, z, RIVER_LANDING.x, RIVER_LANDING.z, 1.85, bite));
  const awayFromBank = smoothstepRange(3.45, 4.15, riverDist);
  const grassInClearing = tache(patchB, -0.16, 0.11);
  const fireCore = 1 - smoothstepRange(1.15, 1.70, Math.hypot(x, z));
  const clearing = worn * awayFromBank;
  const village = clearing * (1 - grassInClearing * (1 - fireCore) * 0.94);

  const pathWidth =
    0.42 + 0.30 * fireWear(x, z) + 0.16 * doorWear(x, z) + warp * 0.10 + fine * 0.16;
  const ribbon = 1 - smoothstepRange(pathWidth, pathWidth + 0.10, pathDistance(x, z));
  const pathStain = 0.78 + 0.22 * tache(valleyFbm(x * 0.53, z * 0.53), -0.08, 0.15);

  return {
    darkTache: tache(patch, -0.04, 0.07),
    lightTache: tache(valleyFbm((x + 4) * 0.27, (z - 2) * 0.27), 0.08, 0.07),
    bank,
    village,
    path: ribbon * pathStain,
    earthStain: tache(valleyFbm((x - 1) * 0.82, (z + 2) * 0.82), 0.06, 0.12),
    clearing,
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

function lobe(x: number, z: number, cx: number, cz: number, radius: number, bite: number): number {
  const dist = Math.hypot(x - cx, z - cz) + bite;
  return 1 - smoothstepRange(radius, radius + 0.70, dist);
}

function fireWear(x: number, z: number): number {
  return 1 - smoothstepRange(0.7, 3.8, Math.hypot(x, z));
}

function doorWear(x: number, z: number): number {
  let nearest = Math.hypot(x - CAMP.shelters[0]!.x, z - CAMP.shelters[0]!.z);
  for (const shelter of CAMP.shelters) {
    nearest = Math.min(nearest, Math.hypot(x - shelter.x, z - shelter.z));
  }
  nearest = Math.min(nearest, Math.hypot(x - CAMP.woodStock.x, z - CAMP.woodStock.z));
  nearest = Math.min(nearest, Math.hypot(x - CAMP.foodStock.x, z - CAMP.foodStock.z));
  nearest = Math.min(nearest, Math.hypot(x - RIVER_LANDING.x, z - RIVER_LANDING.z));
  return 1 - smoothstepRange(0.35, 1.50, nearest);
}

function pathDistance(x: number, z: number): number {
  let best = Number.POSITIVE_INFINITY;
  for (const path of PATHS) {
    for (let i = 0; i < path.length - 1; i += 1) {
      const a = path[i];
      const b = path[i + 1];
      if (!a || !b) continue;
      best = Math.min(best, distanceToSegment(x, z, a.x, a.z, b.x, b.z));
    }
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
