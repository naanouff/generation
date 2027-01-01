import { Mesh } from '@naanouff/w3dts-core';
import { linear, type Road, type Stream } from '../sets/kit';
import { unit, VERTEX_STRIDE, writeVertex, type Triple } from './groundShape';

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
