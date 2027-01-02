import { Mesh } from '@naanouff/w3dts-core';
import { type Rgb } from '../palette';

const STRIDE = 20;
const BLADE_HALF_WIDTH = 0.048;
const BLADE_COUNT = 4;
const BASE_COLOR: Rgb = [1, 1, 1];
const TIP_COLOR: Rgb = [1.12, 1.16, 1.06];

export function createGrassTuftMesh(): Mesh {
  const vertices = new Float32Array(BLADE_COUNT * 4 * STRIDE);
  const indices = new Uint32Array(BLADE_COUNT * 6);
  let vertexCursor = 0;
  let indexCursor = 0;

  for (let blade = 0; blade < BLADE_COUNT; blade += 1) {
    const angle = (blade * Math.PI) / BLADE_COUNT;
    const lean = 0.08;
    const dx = Math.cos(angle) * BLADE_HALF_WIDTH;
    const dz = Math.sin(angle) * BLADE_HALF_WIDTH;
    const nx = -Math.sin(angle) * 0.22;
    const nz = Math.cos(angle) * 0.22;
    const tipX = Math.cos(angle + 1.2) * lean;
    const tipZ = Math.sin(angle + 1.2) * lean;
    const base = vertexCursor;
    vertexCursor = writeVertex(vertices, vertexCursor, -dx, 0, -dz, nx, 0.97, nz, BASE_COLOR);
    vertexCursor = writeVertex(vertices, vertexCursor, dx, 0, dz, nx, 0.97, nz, BASE_COLOR);
    vertexCursor = writeVertex(
      vertices,
      vertexCursor,
      tipX + dx * 0.08,
      1,
      tipZ + dz * 0.08,
      nx,
      0.97,
      nz,
      TIP_COLOR
    );
    vertexCursor = writeVertex(
      vertices,
      vertexCursor,
      tipX - dx * 0.08,
      1,
      tipZ - dz * 0.08,
      nx,
      0.97,
      nz,
      TIP_COLOR
    );
    indices[indexCursor++] = base;
    indices[indexCursor++] = base + 1;
    indices[indexCursor++] = base + 2;
    indices[indexCursor++] = base;
    indices[indexCursor++] = base + 2;
    indices[indexCursor++] = base + 3;
  }

  return new Mesh(vertices, indices, 'valley-grass-tuft');
}

export function writeVertex(
  vertices: Float32Array,
  cursor: number,
  x: number,
  y: number,
  z: number,
  nx: number,
  ny: number,
  nz: number,
  color: Rgb
): number {
  const o = cursor * STRIDE;
  const length = Math.hypot(nx, ny, nz) || 1;
  vertices[o] = x;
  vertices[o + 1] = y;
  vertices[o + 2] = z;
  vertices[o + 7] = nx / length;
  vertices[o + 8] = ny / length;
  vertices[o + 9] = nz / length;
  vertices[o + 10] = 1;
  vertices[o + 15] = 1;
  vertices[o + 16] = color[0];
  vertices[o + 17] = color[1];
  vertices[o + 18] = color[2];
  vertices[o + 19] = 1;
  return cursor + 1;
}
