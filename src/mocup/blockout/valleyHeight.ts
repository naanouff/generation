import FastNoiseLite from 'fastnoise-lite';
import { TerrainPipelineExecutor } from '@naanouff/w3dts-terrain';
import { sampleRiverHit, sampleValleyElevation } from './valleyElevation';
import {
  VALLEY_GRAPH,
  VALLEY_ORIGIN,
  VALLEY_RESOLUTION,
  VALLEY_WORLD_SIZE,
} from './valleyGraph';

export { densifyRiverPath } from './riverCourse';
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
  return sampleRiverHit(x, z).dist;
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
