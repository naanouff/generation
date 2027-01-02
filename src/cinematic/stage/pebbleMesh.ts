import { Mesh } from '@naanouff/w3dts-core';
import { noise } from '../sets/kit';
import { VERTEX_STRIDE, writeVertex, type Triple } from './groundShape';

const [TURNS, RINGS] = [14, 9];
/** Un galet roulé par la rivière : plat, plus long que large, un peu bosselé. Il fait 1 de long, et son milieu est à l’origine. */
export function createPebbleMesh(): Mesh {
  const at = (ring: number, turn: number): Triple => {
    const [down, round] = [(ring / RINGS) * Math.PI, (turn / TURNS) * Math.PI * 2];
    const [x, y, z] = [Math.sin(down) * Math.cos(round), Math.cos(down), Math.sin(down) * Math.sin(round)];
    const bump = 0.86 + 0.28 * noise(x * 1.3 + 4 + y * 0.6, z * 1.3 + 9);
    return [x * 0.5 * bump, y * 0.24 * bump, z * 0.36 * bump];
  };
  const vertices = new Float32Array((RINGS + 1) * (TURNS + 1) * VERTEX_STRIDE);
  const indices: number[] = [];
  for (let ring = 0; ring <= RINGS; ring += 1) {
    for (let turn = 0; turn <= TURNS; turn += 1) {
      const index = ring * (TURNS + 1) + turn;
      const [x, y, z] = at(ring, turn);
      const out: Triple = [x / 0.25, y / 0.0576, z / 0.1296];
      const long = Math.hypot(...out);
      writeVertex(vertices, index, [x, y, z], [out[0] / long, out[1] / long, out[2] / long], [0, 0], [1, 1, 1]);
      if (ring === RINGS || turn === TURNS) continue;
      const below = index + TURNS + 1;
      indices.push(index, index + 1, below, index + 1, below + 1, below);
    }
  }
  return new Mesh(vertices, new Uint32Array(indices), 'pebble');
}
