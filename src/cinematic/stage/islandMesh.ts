import { Mesh } from '@naanouff/w3dts-core';
import type { Island } from '../sets';

/** La disposition des sommets du moteur : position, normale, tangente, couleur. */
const STRIDE = 20;

export function islandGroundMesh(name: string, island: Island, origin: { x: number; z: number }): Mesh {
  const { resolution, size, height } = island;
  const step = size / (resolution - 1);
  const vertices = new Float32Array(resolution * resolution * STRIDE);
  const indices = new Uint32Array((resolution - 1) * (resolution - 1) * 6);
  for (let row = 0; row < resolution; row += 1) {
    for (let col = 0; col < resolution; col += 1) {
      const x = -size / 2 + col * step;
      const z = -size / 2 + row * step;
      const nx = height(x - step, z) - height(x + step, z);
      const nz = height(x, z - step) - height(x, z + step);
      const ny = 2 * step;
      const length = Math.hypot(nx, ny, nz) || 1;
      writeVertex(vertices, row * resolution + col, [origin.x + x, height(x, z), origin.z + z], [nx / length, ny / length, nz / length]);
    }
  }
  let cursor = 0;
  for (let row = 0; row < resolution - 1; row += 1) {
    for (let col = 0; col < resolution - 1; col += 1) {
      const i00 = row * resolution + col;
      const i01 = i00 + resolution;
      indices.set([i00, i01, i00 + 1, i00 + 1, i01, i01 + 1], cursor);
      cursor += 6;
    }
  }
  return new Mesh(vertices, indices, `${name}-ground`);
}

function writeVertex(
  vertices: Float32Array,
  index: number,
  [x, y, z]: readonly [number, number, number],
  [nx, ny, nz]: readonly [number, number, number]
): void {
  vertices.set([x, y, z, 0, 0, 0, 0, nx, ny, nz, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1], index * STRIDE);
}
