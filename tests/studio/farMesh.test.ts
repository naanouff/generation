import { describe, expect, it } from 'vitest';
import { simplify } from '../../src/cinematic/stage/farMesh';
import { VERTEX_STRIDE } from '../../src/cinematic/stage/groundShape';

/** Une grille plate de `side` mailles, avec une bosse d’un mètre en son milieu. */
function bumpedGrid(side: number): { vertices: Float32Array; indices: number[] } {
  const wide = side + 1;
  const vertices = new Float32Array(wide * wide * VERTEX_STRIDE);
  const indices: number[] = [];
  for (let row = 0; row < wide; row += 1) {
    for (let col = 0; col < wide; col += 1) {
      const index = row * wide + col;
      vertices.set([col, row === side / 2 && col === side / 2 ? 1 : 0, row, col / side, row / side, 0, 0, 0, 1, 0], index * VERTEX_STRIDE);
      if (row < side && col < side) indices.push(index, index + wide, index + 1, index + 1, index + wide, index + wide + 1);
    }
  }
  return { vertices, indices };
}

describe('far mesh', () => {
  it('drops flat triangles first, and keeps the bump', () => {
    const { vertices, indices } = bumpedGrid(10);
    const light = simplify(vertices, indices, 60);
    expect(light.length / 3).toBeLessThanOrEqual(60);
    expect(light.length).toBeGreaterThan(0);
    const heights = [...light].map((vertex) => vertices[vertex * VERTEX_STRIDE + 1]!);
    expect(Math.max(...heights)).toBe(1);
  });

  it('leaves no triangle flat on a line, and none facing the other way', () => {
    const { vertices, indices } = bumpedGrid(10);
    const light = simplify(vertices, indices, 60);
    for (let face = 0; face < light.length; face += 3) {
      const [a, b, c] = [0, 1, 2].map((corner) => light[face + corner]! * VERTEX_STRIDE);
      const [x, z] = [(at: number) => vertices[at]!, (at: number) => vertices[at + 2]!];
      const up = (z(b!) - z(a!)) * (x(c!) - x(a!)) - (x(b!) - x(a!)) * (z(c!) - z(a!));
      expect(up).toBeGreaterThan(0);
    }
  });

  it('keeps the painting of a seam on its own side', () => {
    const { vertices, indices } = bumpedGrid(4);
    // La même grille, à côté : le bord commun a deux sommets par point, chacun avec sa texture.
    const twin = vertices.slice();
    for (let at = 0; at < twin.length; at += VERTEX_STRIDE) {
      twin[at] = twin[at]! + 4;
      twin[at + 3] = twin[at + 3]! + 10;
    }
    const both = new Float32Array([...vertices, ...twin]);
    const count = vertices.length / VERTEX_STRIDE;
    const light = simplify(both, [...indices, ...indices.map((index) => index + count)], 24);
    for (let face = 0; face < light.length; face += 3) {
      const sides = new Set([0, 1, 2].map((corner) => both[light[face + corner]! * VERTEX_STRIDE + 3]! >= 10));
      expect(sides.size).toBe(1);
    }
  });
});
