import { Mesh } from '@naanouff/w3dts-core';
import {
  densifyRiverPath,
  sampleRiverWaterHeight,
  sampleValleyHeight,
  type ValleyHeightfield,
} from './valleyHeight';

const STRIDE = 20;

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

  for (let i = 0; i < path.length; i += 1) {
    const prev = path[Math.max(0, i - 1)];
    const next = path[Math.min(path.length - 1, i + 1)];
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const length = Math.hypot(tx, tz) || 1;
    const px = -tz / length;
    const pz = tx / length;
    const point = path[i];
    const y = sampleRiverWaterHeight(point.x, point.z) + yOffset;
    pushWaterVertex(vertices, point.x + px * halfWidth, y, point.z + pz * halfWidth);
    pushWaterVertex(vertices, point.x - px * halfWidth, y, point.z - pz * halfWidth);
  }

  for (let i = 0; i < path.length - 1; i += 1) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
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

function pushWaterVertex(vertices: number[], x: number, y: number, z: number): void {
  vertices.push(x, y, z, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1);
}
