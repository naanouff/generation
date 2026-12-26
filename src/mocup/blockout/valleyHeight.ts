import FastNoiseLite from 'fastnoise-lite';
import { TerrainPipelineExecutor } from '@naanouff/w3dts-terrain';
import { RIVER_SPLINE } from '../layout';
import { sampleValleyElevation } from './valleyElevation';
import {
  VALLEY_GRAPH,
  VALLEY_ORIGIN,
  VALLEY_RESOLUTION,
  VALLEY_WORLD_SIZE,
} from './valleyGraph';

export { sampleRiverWaterHeight } from './valleyElevation';

export type ValleyHeightfield = {
  originX: number;
  originZ: number;
  worldSize: number;
  resolution: number;
  heights: Float32Array;
};

export function bakeValley(): ValleyHeightfield {
  const executor = new TerrainPipelineExecutor(VALLEY_GRAPH, new FastNoiseLite(7));
  const bake = executor.run(
    VALLEY_ORIGIN,
    VALLEY_ORIGIN,
    VALLEY_WORLD_SIZE,
    VALLEY_RESOLUTION
  );

  const heights = new Float32Array(bake.heights);
  const field: ValleyHeightfield = {
    originX: bake.originX,
    originZ: bake.originZ,
    worldSize: bake.worldSize,
    resolution: bake.resolution,
    heights,
  };

  applyElevationMap(field);
  return field;
}

export function densifyRiverPath(
  points: readonly { x: number; z: number }[],
  samplesPerSegment: number
): { x: number; z: number }[] {
  if (points.length < 2) return points.map((point) => ({ x: point.x, z: point.z }));

  const path: { x: number; z: number }[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    for (let sample = 0; sample < samplesPerSegment; sample += 1) {
      path.push(catmullRom(p0, p1, p2, p3, sample / samplesPerSegment));
    }
  }
  const last = points[points.length - 1];
  path.push({ x: last.x, z: last.z });
  return path;
}

export function sampleValleyHeight(field: ValleyHeightfield, x: number, z: number): number {
  const step = field.worldSize / Math.max(1, field.resolution - 1);
  const gx = (x - field.originX) / step;
  const gz = (z - field.originZ) / step;
  const x0 = clampIndex(Math.floor(gx), field.resolution);
  const z0 = clampIndex(Math.floor(gz), field.resolution);
  const x1 = clampIndex(x0 + 1, field.resolution);
  const z1 = clampIndex(z0 + 1, field.resolution);
  const tx = gx - Math.floor(gx);
  const tz = gz - Math.floor(gz);
  const h00 = heightAt(field, x0, z0);
  const h10 = heightAt(field, x1, z0);
  const h01 = heightAt(field, x0, z1);
  const h11 = heightAt(field, x1, z1);
  const hx0 = h00 + (h10 - h00) * tx;
  const hx1 = h01 + (h11 - h01) * tx;
  return hx0 + (hx1 - hx0) * tz;
}

function applyElevationMap(field: ValleyHeightfield): void {
  forEachCell(field, (x, z, index) => {
    field.heights[index] = sampleValleyElevation(x, z);
  });
}

export function distanceToRiver(x: number, z: number): number {
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i < RIVER_SPLINE.length - 1; i += 1) {
    const a = RIVER_SPLINE[i];
    const b = RIVER_SPLINE[i + 1];
    best = Math.min(best, distanceToSegment(x, z, a.x, a.z, b.x, b.z));
  }
  return best;
}

function catmullRom(
  p0: { x: number; z: number },
  p1: { x: number; z: number },
  p2: { x: number; z: number },
  p3: { x: number; z: number },
  t: number
): { x: number; z: number } {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    z: 0.5 * (2 * p1.z + (-p0.z + p2.z) * t + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 + (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3),
  };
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
  const dx = px - (ax + abx * t);
  const dz = pz - (az + abz * t);
  return Math.hypot(dx, dz);
}

function forEachCell(
  field: ValleyHeightfield,
  visit: (x: number, z: number, index: number) => void
): void {
  const step = field.worldSize / Math.max(1, field.resolution - 1);
  for (let row = 0; row < field.resolution; row += 1) {
    for (let col = 0; col < field.resolution; col += 1) {
      const x = field.originX + col * step;
      const z = field.originZ + row * step;
      visit(x, z, row * field.resolution + col);
    }
  }
}

function heightAt(field: ValleyHeightfield, col: number, row: number): number {
  return field.heights[row * field.resolution + col] ?? 0;
}

function clampIndex(value: number, resolution: number): number {
  return Math.max(0, Math.min(resolution - 1, value));
}
