import { RIVER_FORD, RIVER_SPLINE } from '../layout';
import type { Rgb } from '../palette';
import { collectRiverBendStones } from './riverStones';
import { bakeValley } from './valleyHeight';
import { sampleRiverHit, sampleRiverWaterHeight, sampleValleyElevation } from './valleyElevation';

const BEND_STONES = collectRiverBendStones(bakeValley()).map((stone) => ({ ...stone, flow: flowAt(stone) }));

export function sampleValleyWaterFoam(
  uv: readonly [number, number],
  time: number,
  world: readonly [number, number, number],
  steepness = 0
): number {
  const shore = Math.min(uv[0], 1 - uv[0]);
  const drift = uv[1] * 1.15 - time * 0.85;
  const lap =
    waterNoise(uv[1] * 1.7 - time * 0.45, Math.floor(uv[0] + 0.5) * 7) * 0.7 + waterNoise(uv[1] * 5.1 - time * 0.7, 2.6) * 0.3;
  const contact = 1 - smoothstep(-0.005, 0.018 + 0.05 * lap, shore);
  const n = waterNoise(uv[0] * 7.4, drift);
  const n2 = waterNoise(uv[0] * 16.0 + 1.4, drift * 1.7);
  const broken = smoothstep(0.18, 0.7, n * 0.58 + n2 * 0.42);
  const bank = clamp(contact * (0.5 + 0.5 * broken), 0, 1);
  return Math.max(bank, stoneFoam(world, time), riffleFoam(uv, time, world), fallFoam(uv, time, steepness));
}

/** Sens du courant au coude le plus proche. */
function flowAt({ x, z }: { x: number; z: number }): { x: number; z: number } {
  let bend = 1;
  for (let index = 2; index < RIVER_SPLINE.length - 1; index += 1) {
    const [near, best] = [RIVER_SPLINE[index]!, RIVER_SPLINE[bend]!];
    if (Math.hypot(near.x - x, near.z - z) < Math.hypot(best.x - x, best.z - z)) bend = index;
  }
  const dx = RIVER_SPLINE[bend + 1]!.x - RIVER_SPLINE[bend - 1]!.x;
  const dz = RIVER_SPLINE[bend + 1]!.z - RIVER_SPLINE[bend - 1]!.z;
  const length = Math.hypot(dx, dz) || 1;
  return { x: dx / length, z: dz / length };
}

function fallFoam(uv: readonly [number, number], time: number, steepness: number): number {
  const streak = waterNoise(uv[0] * 9.0, uv[1] * 4.0 - time * 3.2);
  return smoothstep(0.3, 0.7, steepness) * (0.75 + 0.25 * streak);
}

/** Les galets du gué, à fleur d’eau, cassent le courant. */
function riffleFoam(uv: readonly [number, number], time: number, world: readonly [number, number, number]): number {
  const reach = Math.hypot((world[0] - RIVER_FORD.x) / 3.2, (world[2] - RIVER_FORD.z - 0.4) / 1.7);
  const n = waterNoise(uv[0] * 13, uv[1] * 2.6 - time * 1.9);
  const n2 = waterNoise(uv[0] * 29 + 2.7, uv[1] * 5.5 - time * 2.6);
  return (1 - smoothstep(0.35, 1, reach)) * smoothstep(0.55, 0.8, n * 0.62 + n2 * 0.38) * 0.8;
}

/** Les deux bras d’écume qu’un bloc laisse derrière lui, ouverts vers l’aval. */
function wakeFoam(
  world: readonly [number, number, number],
  stone: (typeof BEND_STONES)[number],
  time: number
): number {
  const dx = world[0] - stone.x;
  const dz = world[2] - stone.z;
  const along = dx * stone.flow.x + dz * stone.flow.z;
  const across = Math.abs(dz * stone.flow.x - dx * stone.flow.z);
  const arm = Math.abs(across - 0.3 - stone.height * 0.4 - along * 0.24);
  const line = 1 - smoothstep(0.03, 0.16, arm);
  const fade = smoothstep(-0.1, 0.3, along) * (1 - smoothstep(0.8, 3.6, along));
  const n = waterNoise(across * 6, along * 3.4 - time * 2.4);
  return line * fade * smoothstep(0.3, 0.65, n) * 0.8;
}

function stoneFoam(world: readonly [number, number, number], time: number): number {
  let foam = 0;
  for (const stone of BEND_STONES) {
    const dist = Math.hypot(world[0] - stone.x, world[2] - stone.z);
    const radius = 0.38 + stone.height * 1.05;
    const ring = 1 - smoothstep(radius * 0.48, radius, dist);
    const n = waterNoise(world[0] * 3.4 + time * 0.2, world[2] * 3.4 - time * 0.55);
    foam = Math.max(foam, ring * (0.62 + 0.38 * n), wakeFoam(world, stone, time));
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
  const shallow: Rgb = [0.36, 0.6, 0.68];
  const deepColor: Rgb = [0.1, 0.3, 0.27];
  let color = mix(shallow, deepColor, deep);
  const foam = sampleValleyWaterFoam(uv, time, world);
  const caustic = waterCaustic(uv, time) * clamp(weatherClear, 0, 1) * (1 - foam) * (0.35 + 0.65 * (1 - deep));
  color = [
    color[0] + 0.55 * caustic * 0.2,
    color[1] + 0.72 * caustic * 0.2,
    color[2] + 0.58 * caustic * 0.2,
  ];
  const streak = waterStreak(uv, time) * deep * 0.22;
  color = [color[0] + 0.62 * streak, color[1] + 0.74 * streak, color[2] + 0.76 * streak];
  return mix(color, [0.97, 0.99, 1], foam);
}

export function sampleValleyWaterOpacity(
  uv: readonly [number, number],
  time: number,
  world: readonly [number, number, number]
): number {
  const deep = waterDeep(uv, world);
  return mix1(mix1(0.12, 0.6, deep), 0.94, sampleValleyWaterFoam(uv, time, world));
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

/** Les longs fils de lumière que le courant tire à la surface. */
function waterStreak(uv: readonly [number, number], time: number): number {
  const sway = waterNoise(uv[1] * 0.35 - time * 0.2, 3.3) * 1.6;
  return smoothstep(0.66, 0.92, waterNoise(uv[0] * 24 + sway, uv[1] * 0.5 - time * 0.9));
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
