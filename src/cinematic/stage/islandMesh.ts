import { Mesh } from '@naanouff/w3dts-core';
import { linear, type Island, type Rgb, type Road, type Stream } from '../sets/kit';

/** La disposition des sommets du moteur : position, normale, tangente, coordonnées de texture, couleur. */
export const VERTEX_STRIDE = 20;

type Ground = Pick<Island, 'size' | 'resolution' | 'height' | 'paint' | 'matter' | 'focus'>;
export type Triple = readonly [number, number, number];

/** La place des sommets sur un côté, une rangée de plus à chaque bout. Autour de `focus`, ils se serrent. */
export function gridLine(size: number, resolution: number, focus?: { at: number; fine: number }): Float64Array {
  return Float64Array.from({ length: resolution + 2 }, (_, index) => {
    const u = ((index - 1) / (resolution - 1)) * 2 - 1;
    if (!focus) return (u * size) / 2;
    return (size / 2) * (focus.fine * u + (1 - focus.fine) * u ** 3) + focus.at * (1 - u * u);
  });
}

/** Un sol en relief, peint à ses sommets. `skip` laisse un trou : une maille dont le centre y tombe n’est pas dessinée. */
export function islandGroundMesh(name: string, ground: Ground, skip: (x: number, z: number) => boolean = () => false): Mesh {
  const { resolution, size, height, paint, matter, focus } = ground;
  const xs = gridLine(size, resolution, focus && { at: focus.x, fine: focus.fine });
  const zs = gridLine(size, resolution, focus && { at: focus.z, fine: focus.fine });
  // Une rangée de plus de chaque côté : les pentes du bord se mesurent comme les autres.
  const wide = resolution + 2;
  const heights = new Float32Array(wide * wide);
  for (let row = 0; row < wide; row += 1) for (let col = 0; col < wide; col += 1) heights[row * wide + col] = height(xs[col]!, zs[row]!);
  const read = (row: number, col: number): number => heights[(row + 1) * wide + col + 1]!;

  const vertices = new Float32Array(resolution * resolution * VERTEX_STRIDE);
  const indices: number[] = [];
  for (let row = 0; row < resolution; row += 1) {
    for (let col = 0; col < resolution; col += 1) {
      const [x, z] = [xs[col + 1]!, zs[row + 1]!];
      const slopeX = (read(row, col + 1) - read(row, col - 1)) / (xs[col + 2]! - xs[col]!);
      const slopeZ = (read(row + 1, col) - read(row - 1, col)) / (zs[row + 2]! - zs[row]!);
      const normal = unit([-slopeX, 1, -slopeZ]);
      const steep = 1 - normal[1];
      const { snow, stone, haze } = matter?.(x, z, steep) ?? { snow: 0, stone: 0, haze: 0 };
      const index = row * resolution + col;
      writeVertex(vertices, index, [x, read(row, col), z], normal, [snow, haze > 0 ? -haze : stone], linear(paint(x, z, steep)));
      if (row === resolution - 1 || col === resolution - 1 || skip((x + xs[col + 2]!) / 2, (z + zs[row + 2]!) / 2)) continue;
      const below = index + resolution;
      indices.push(index, below, index + 1, index + 1, below, below + 1);
    }
  }
  return new Mesh(vertices, new Uint32Array(indices), `${name}-ground`);
}

/** Le ruban d’un chemin, posé sur le sol, avec son relief. */
export function roadMesh(name: string, { points, asides, height, paint, matter }: Road): Mesh {
  const wide = asides.length;
  const places = points.flatMap((point, index): Triple[] => {
    const [before, after] = [points[Math.max(0, index - 1)]!, points[Math.min(points.length - 1, index + 1)]!];
    const flat = Math.hypot(after.x - before.x, after.z - before.z) || 1;
    const [alongX, alongZ] = [(after.x - before.x) / flat, (after.z - before.z) / flat];
    return asides.map((aside) => {
      const [x, z] = [point.x - alongZ * aside, point.z + alongX * aside];
      return [x, height(x, z, aside), z];
    });
  });
  const vertices = new Float32Array(places.length * VERTEX_STRIDE);
  const indices: number[] = [];
  places.forEach(([x, y, z], index) => {
    const [row, col] = [Math.floor(index / wide), index % wide];
    const at = (line: number, rank: number): Triple => places[Math.min(points.length - 1, Math.max(0, line)) * wide + Math.min(wide - 1, Math.max(0, rank))]!;
    const [back, front, left, right] = [at(row - 1, col), at(row + 1, col), at(row, col - 1), at(row, col + 1)];
    const [ax, ay, az] = [front[0] - back[0], front[1] - back[1], front[2] - back[2]];
    const [bx, by, bz] = [right[0] - left[0], right[1] - left[1], right[2] - left[2]];
    const normal = unit([by * az - bz * ay, bz * ax - bx * az, bx * ay - by * ax]);
    const { snow, stone, haze } = matter(x, z, asides[col]!);
    writeVertex(vertices, index, [x, y, z], normal[1] < 0 ? [-normal[0], -normal[1], -normal[2]] : normal, [snow, haze > 0 ? -haze : stone], linear(paint(x, z, asides[col]!)));
    if (row === points.length - 1 || col === wide - 1) return;
    indices.push(index, index + 1, index + wide, index + 1, index + wide + 1, index + wide);
  });
  // Vus d’en haut, les triangles tournent dans le même sens que ceux du sol.
  return new Mesh(vertices, new Uint32Array(indices), `${name}-road`);
}

/** Le ruban d’un cours d’eau. Ses coordonnées de texture : la largeur de −1 à 1, puis les mètres depuis la source. */
/** La couleur porte la pente et les remous de l’eau. */
export function streamMesh(name: string, stream: Stream): Mesh {
  const vertices = new Float32Array(stream.length * 2 * VERTEX_STRIDE);
  const indices: number[] = [];
  let along = 0;
  let churn = 0;
  stream.forEach((point, index) => {
    const before = stream[Math.max(0, index - 1)]!;
    const after = stream[Math.min(stream.length - 1, index + 1)]!;
    const flat = Math.hypot(after.x - before.x, after.z - before.z) || 1;
    const flow = [(after.x - before.x) / flat, (after.z - before.z) / flat] as const;
    const fall = (before.y - after.y) / flat;
    const run = index > 0 ? Math.hypot(point.x - before.x, point.y - before.y, point.z - before.z) : 0;
    along += run;
    // L’eau bout au pied d’une chute, puis se calme en quelques mètres.
    churn = Math.max(Math.min(1, fall), churn * Math.exp(-run / 1.8));
    const normal = unit([flow[0] * fall, 1, flow[1] * fall]);
    for (const side of [-1, 1]) {
      const x = point.x - flow[1] * side * point.halfWidth;
      const z = point.z + flow[0] * side * point.halfWidth;
      // Le rouge dit la pente, le vert les remous : l’eau blanchit où elle tombe et où elle vient de tomber.
      writeVertex(vertices, index * 2 + (side + 1) / 2, [x, point.y, z], normal, [side, along], [Math.min(1, fall), churn, 0]);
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

export function writeVertex(
  vertices: Float32Array | number[],
  index: number,
  position: Triple,
  normal: Triple,
  [u, v]: readonly [number, number],
  color: Rgb
): void {
  // Le moteur range la texture en 3–4, avant la normale.
  const vertex = [...position, u, v, u, v, ...normal, 1, 0, 0, 0, 0, 1, ...color, 1];
  for (let at = 0; at < VERTEX_STRIDE; at += 1) vertices[index * VERTEX_STRIDE + at] = vertex[at]!;
}
