import { Mesh } from '@naanouff/w3dts-core';
import { linear, type Island, type Rgb, type Stream } from '../sets/kit';

/** La disposition des sommets du moteur : position, normale, tangente, coordonnées de texture, couleur. */
export const VERTEX_STRIDE = 20;

type Ground = Pick<Island, 'size' | 'resolution' | 'height' | 'paint'>;
type Origin = { x: number; z: number };
type Triple = readonly [number, number, number];

/** Un sol en relief, peint à ses sommets. `skip` laisse un trou : une maille dont le centre y tombe n’est pas dessinée. */
export function islandGroundMesh(name: string, ground: Ground, origin: Origin, skip: (x: number, z: number) => boolean = () => false): Mesh {
  const { resolution, size, height, paint } = ground;
  const step = size / (resolution - 1);
  const at = (index: number): number => index * step - size / 2;
  // Une rangée de plus de chaque côté : les pentes du bord se mesurent comme les autres.
  const wide = resolution + 2;
  const heights = new Float32Array(wide * wide);
  for (let row = 0; row < wide; row += 1) for (let col = 0; col < wide; col += 1) heights[row * wide + col] = height(at(col - 1), at(row - 1));
  const read = (row: number, col: number): number => heights[(row + 1) * wide + col + 1]!;

  const vertices = new Float32Array(resolution * resolution * VERTEX_STRIDE);
  const indices: number[] = [];
  for (let row = 0; row < resolution; row += 1) {
    for (let col = 0; col < resolution; col += 1) {
      const [x, z] = [at(col), at(row)];
      const normal = unit([read(row, col - 1) - read(row, col + 1), 2 * step, read(row - 1, col) - read(row + 1, col)]);
      const index = row * resolution + col;
      writeVertex(vertices, index, [origin.x + x, read(row, col), origin.z + z], normal, [0, 0], linear(paint(x, z, 1 - normal[1])));
      if (row === resolution - 1 || col === resolution - 1 || skip(x + step / 2, z + step / 2)) continue;
      const below = index + resolution;
      indices.push(index, below, index + 1, index + 1, below, below + 1);
    }
  }
  return new Mesh(vertices, new Uint32Array(indices), `${name}-ground`);
}

/** Le ruban d’un cours d’eau. Ses coordonnées de texture : la largeur de −1 à 1, puis les mètres depuis la source. */
export function streamMesh(name: string, stream: Stream, origin: Origin): Mesh {
  const vertices = new Float32Array(stream.length * 2 * VERTEX_STRIDE);
  const indices: number[] = [];
  let along = 0;
  stream.forEach((point, index) => {
    const before = stream[Math.max(0, index - 1)]!;
    const after = stream[Math.min(stream.length - 1, index + 1)]!;
    const flat = Math.hypot(after.x - before.x, after.z - before.z) || 1;
    const flow = [(after.x - before.x) / flat, (after.z - before.z) / flat] as const;
    const fall = (before.y - after.y) / flat;
    if (index > 0) along += Math.hypot(point.x - before.x, point.y - before.y, point.z - before.z);
    const normal = unit([flow[0] * fall, 1, flow[1] * fall]);
    for (const side of [-1, 1]) {
      const x = origin.x + point.x - flow[1] * side * point.halfWidth;
      const z = origin.z + point.z + flow[0] * side * point.halfWidth;
      // Le rouge dit la pente : l’eau blanchit où elle tombe.
      writeVertex(vertices, index * 2 + (side + 1) / 2, [x, point.y, z], normal, [side, along], [Math.min(1, fall), 0, 0]);
    }
    if (index > 0) {
      const at = index * 2;
      indices.push(at - 2, at - 1, at, at, at - 1, at + 1);
    }
  });
  return new Mesh(vertices, new Uint32Array(indices), `${name}-stream`);
}

function unit([x, y, z]: Triple): Triple {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
}

function writeVertex(vertices: Float32Array, index: number, position: Triple, normal: Triple, [u, v]: readonly [number, number], color: Rgb): void {
  // Le moteur range la texture en 3–4, avant la normale.
  vertices.set([...position, u, v, u, v, ...normal, 1, 0, 0, 0, 0, 1, ...color, 1], index * VERTEX_STRIDE);
}
