import { describe, expect, it } from 'vitest';
import { isClosed } from '../src/mocup/blockout/closedMesh';

const STRIDE = 20;
const FACES = [0, 2, 1, 0, 1, 3, 1, 2, 3, 0, 3, 2];

/** Un tétraèdre, faces vers l’extérieur, dont chaque face a ses propres sommets comme après une couture. */
function tetrahedron(shift = 0): Float32Array {
  const points = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const vertices = new Float32Array(FACES.length * STRIDE);
  FACES.forEach((point, index) => vertices.set([points[point]![0]! + shift, points[point]![1]!, points[point]![2]!], index * STRIDE));
  return vertices;
}
const all = FACES.map((_, index) => index);

describe('closed mesh', () => {
  it('sees a closed volume through its seams, wherever it stands', () => {
    expect(isClosed(tetrahedron(), all)).toBe(true);
    expect(isClosed(tetrahedron(-5), all)).toBe(true);
  });

  it('refuses a volume with a hole, or turned inside out', () => {
    expect(isClosed(tetrahedron(), all.slice(3))).toBe(false);
    expect(isClosed(tetrahedron(), [...all].reverse())).toBe(false);
  });

  it('refuses a model with one piece turned inside out', () => {
    const both = new Float32Array([...tetrahedron(), ...tetrahedron(4)]);
    const turned = [...all].reverse().map((index) => index + all.length);
    expect(isClosed(both, [...all, ...turned])).toBe(false);
  });
});
