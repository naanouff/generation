import type { Rgb } from '../palette';
import { collectRiverBendStones } from './riverStones';
import { bakeValley } from './valleyHeight';
import { sampleRiverHit, sampleRiverWaterHeight, sampleValleyElevation } from './valleyElevation';

const BEND_STONES = collectRiverBendStones(bakeValley());

export function sampleValleyWaterFoam(
  uv: readonly [number, number],
  time: number,
  world: readonly [number, number, number],
  steepness = 0
): number {
  const shore = Math.min(uv[0], 1 - uv[0]);
  const contact = 1 - smoothstep(-0.005, 0.055, shore);
  const drift = uv[1] * 1.15 - time * 0.85;
  const n = waterNoise(uv[0] * 7.4, drift);
  const n2 = waterNoise(uv[0] * 16.0 + 1.4, drift * 1.7);
  const broken = smoothstep(0.18, 0.7, n * 0.58 + n2 * 0.42);
  const bank = clamp(contact * (0.78 + 0.22 * broken), 0, 1);
  return Math.max(bank, stoneFoam(world, time), fallFoam(uv, time, steepness));
}

function fallFoam(uv: readonly [number, number], time: number, steepness: number): number {
  const streak = waterNoise(uv[0] * 9.0, uv[1] * 4.0 - time * 3.2);
  return smoothstep(0.3, 0.7, steepness) * (0.75 + 0.25 * streak);
}

function stoneFoam(world: readonly [number, number, number], time: number): number {
  let foam = 0;
  for (const stone of BEND_STONES) {
    const dist = Math.hypot(world[0] - stone.x, world[2] - stone.z);
    const radius = 0.38 + stone.height * 1.05;
    const ring = 1 - smoothstep(radius * 0.48, radius, dist);
    const n = waterNoise(world[0] * 3.4 + time * 0.2, world[2] * 3.4 - time * 0.55);
    foam = Math.max(foam, ring * (0.62 + 0.38 * n));
  }
  return foam;
}

export function sampleValleyWaterVertexWave(x: number, z: number, time: number): number {
  const warp = Math.sin(x * 0.63 + z * 0.29) * 2.1;
  const waveA = Math.sin(z * 1.17 - time * 1.15 + warp) * 0.018;
  const waveB = Math.sin(x * 1.83 + z * 0.47 - time * 0.92) * 0.011;
  const waveC = Math.sin((x + z) * 2.35 - time * 1.55) * 0.007;
  return waveA + waveB + waveC;
}

export function sampleValleyWaterLook(
  uv: readonly [number, number],
  time: number,
  weatherClear: number,
  world: readonly [number, number, number]
): Rgb {
  const deep = waterDeep(uv, world);
  const shallow: Rgb = [0.42, 0.72, 0.92];
  const deepColor: Rgb = [0.18, 0.4, 0.3];
  let color = mix(shallow, deepColor, deep);
  const foam = sampleValleyWaterFoam(uv, time, world);
  const caustic = waterCaustic(uv, time) * clamp(weatherClear, 0, 1) * (1 - foam) * (0.35 + 0.65 * (1 - deep));
  color = [
    color[0] + 0.55 * caustic * 0.2,
    color[1] + 0.72 * caustic * 0.2,
    color[2] + 0.58 * caustic * 0.2,
  ];
  return mix(color, [0.97, 0.99, 1], foam);
}

export function sampleValleyWaterOpacity(
  uv: readonly [number, number],
  time: number,
  world: readonly [number, number, number]
): number {
  const deep = waterDeep(uv, world);
  return mix1(mix1(0.1, 0.52, deep), 0.94, sampleValleyWaterFoam(uv, time, world));
}

export function sampleValleyWaterTransmission(
  uv: readonly [number, number],
  time: number,
  world: readonly [number, number, number]
): number {
  const deep = waterDeep(uv, world);
  return mix1(mix1(0.96, 0.55, deep), 0.06, sampleValleyWaterFoam(uv, time, world));
}

function waterDeep(uv: readonly [number, number], world: readonly [number, number, number]): number {
  const across = Math.min(uv[0], 1 - uv[0]);
  const fromUv = smoothstep(0.16, 0.46, across);
  const water = sampleRiverWaterHeight(world[0], world[2]);
  const depth = Math.max(0, water - sampleValleyElevation(world[0], world[2]));
  const fromDepth = smoothstep(0.02, 0.3, depth);
  const nearRiver = 1 - smoothstep(2.6, 3.4, sampleRiverHit(world[0], world[2]).dist);
  return clamp(fromUv * 0.45 + fromDepth * 0.55 * nearRiver, 0, 1);
}

function waterCaustic(uv: readonly [number, number], time: number): number {
  const flow = uv[1] * 0.68 - time * 0.52;
  const a = waterNoise(uv[0] * 8.6, flow);
  const b = waterNoise(uv[0] * 8.6 * 1.62 + 1.7, flow * 1.62 + time * 0.21);
  const ridge = 1 - smoothstep(0.018, 0.155, Math.abs(a - b));
  return ridge * ridge;
}

function waterNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = waterHash(ix, iz);
  const b = waterHash(ix + 1, iz);
  const c = waterHash(ix, iz + 1);
  const d = waterHash(ix + 1, iz + 1);
  return mix1(mix1(a, b, ux), mix1(c, d, ux), uz);
}

function waterHash(x: number, z: number): number {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return value - Math.floor(value);
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  const u = clamp(t, 0, 1);
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}

function mix1(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = clamp((value - edge0) / Math.max(edge1 - edge0, 1e-5), 0, 1);
  return t * t * (3 - 2 * t);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
