import { Mesh } from '@naanouff/w3dts-core';
import { RIVER } from '../layout';
import {
  densifyRiverPath,
  sampleRiverWaterHeight,
  sampleValleyHeight,
  type ValleyHeightfield,
} from './valleyHeight';

const STRIDE = 20;
export const RIVER_MESH_COLUMNS = 8;

export function createValleyMesh(field: ValleyHeightfield): Mesh {
  const resolution = field.resolution;
  const vertexCount = resolution * resolution;
  const vertices = new Float32Array(vertexCount * STRIDE);
  const indices = new Uint32Array((resolution - 1) * (resolution - 1) * 6);
  const step = field.worldSize / Math.max(1, resolution - 1);

  for (let row = 0; row < resolution; row += 1) {
    for (let col = 0; col < resolution; col += 1) {
      const x = field.originX + col * step;
      const z = field.originZ + row * step;
      const y = field.heights[row * resolution + col] ?? 0;
      const dx = sampleValleyHeight(field, x + step, z) - sampleValleyHeight(field, x - step, z);
      const dz = sampleValleyHeight(field, x, z + step) - sampleValleyHeight(field, x, z - step);
      const nx = -dx;
      const ny = 2 * step;
      const nz = -dz;
      const length = Math.hypot(nx, ny, nz) || 1;
      writeVertex(
        vertices,
        row * resolution + col,
        x,
        y,
        z,
        nx / length,
        ny / length,
        nz / length,
        1,
        1,
        1
      );
    }
  }

  let cursor = 0;
  for (let row = 0; row < resolution - 1; row += 1) {
    for (let col = 0; col < resolution - 1; col += 1) {
      const i00 = row * resolution + col;
      const i10 = i00 + 1;
      const i01 = i00 + resolution;
      const i11 = i01 + 1;
      indices[cursor++] = i00;
      indices[cursor++] = i01;
      indices[cursor++] = i10;
      indices[cursor++] = i10;
      indices[cursor++] = i01;
      indices[cursor++] = i11;
    }
  }

  return new Mesh(vertices, indices, 'valley-heightfield');
}

export function createRiverMesh(
  field: ValleyHeightfield,
  points: readonly { x: number; z: number }[],
  halfWidth: number,
  yOffset = 0.02
): Mesh {
  const path = densifyRiverPath(points, 8);
  const vertices: number[] = [];
  const indices: number[] = [];
  let traveled = 0;

  for (let i = 0; i < path.length; i += 1) {
    const prev = path[Math.max(0, i - 1)];
    const next = path[Math.min(path.length - 1, i + 1)];
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const length = Math.hypot(tx, tz) || 1;
    const px = -tz / length;
    const pz = tx / length;
    const point = path[i];
    if (i > 0) {
      const previous = path[i - 1];
      traveled += Math.hypot(point.x - (previous?.x ?? point.x), point.z - (previous?.z ?? point.z));
    }
    const y = sampleRiverWaterHeight(point.x, point.z) + yOffset;
    const meshWidth = Math.max(halfWidth, RIVER.bankHalfWidth + 0.7);
    const leftShore = riverShoreWidth(field, point.x, point.z, px, pz, y, halfWidth);
    const rightShore = riverShoreWidth(field, point.x, point.z, -px, -pz, y, halfWidth);
    const leftU = 0.5 - 0.5 * (meshWidth / leftShore);
    const rightU = 0.5 + 0.5 * (meshWidth / rightShore);
    for (let column = 0; column <= RIVER_MESH_COLUMNS; column += 1) {
      const t = column / RIVER_MESH_COLUMNS;
      const across = meshWidth * (1 - 2 * t);
      pushWaterVertex(
        vertices,
        point.x + px * across,
        y,
        point.z + pz * across,
        leftU + (rightU - leftU) * t,
        traveled
      );
    }
  }

  const row = RIVER_MESH_COLUMNS + 1;
  for (let i = 0; i < path.length - 1; i += 1) {
    for (let column = 0; column < RIVER_MESH_COLUMNS; column += 1) {
      const a = i * row + column;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  return new Mesh(new Float32Array(vertices), new Uint32Array(indices), 'valley-river');
}

function writeVertex(
  vertices: Float32Array,
  index: number,
  x: number,
  y: number,
  z: number,
  nx: number,
  ny: number,
  nz: number,
  r: number,
  g: number,
  b: number
): void {
  const o = index * STRIDE;
  vertices[o] = x;
  vertices[o + 1] = y;
  vertices[o + 2] = z;
  vertices[o + 3] = 0;
  vertices[o + 4] = 0;
  vertices[o + 5] = 0;
  vertices[o + 6] = 0;
  vertices[o + 7] = nx;
  vertices[o + 8] = ny;
  vertices[o + 9] = nz;
  vertices[o + 10] = 1;
  vertices[o + 11] = 0;
  vertices[o + 12] = 0;
  vertices[o + 13] = 0;
  vertices[o + 14] = 0;
  vertices[o + 15] = 1;
  vertices[o + 16] = r;
  vertices[o + 17] = g;
  vertices[o + 18] = b;
  vertices[o + 19] = 1;
}

function riverShoreWidth(
  field: ValleyHeightfield,
  x: number,
  z: number,
  dirX: number,
  dirZ: number,
  waterY: number,
  minWidth: number
): number {
  const maxWidth = RIVER.bankHalfWidth + 0.8;
  let wet = minWidth;

  for (let dist = minWidth; dist <= maxWidth; dist += 0.04) {
    const height = sampleValleyHeight(field, x + dirX * dist, z + dirZ * dist);
    if (height >= waterY) {
      return dist + 0.08;
    }
    wet = dist;
  }

  return wet;
}

function pushWaterVertex(
  vertices: number[],
  x: number,
  y: number,
  z: number,
  u: number,
  v: number
): void {
  vertices.push(x, y, z, u, v, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1);
}
