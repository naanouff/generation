import { Mesh } from '@naanouff/w3dts-core';
import { weld } from '../../mocup/blockout/closedMesh';
import { VERTEX_STRIDE } from './groundShape';

/** Ce que coûte d’effacer un point : la somme des carrés des distances aux plans de ses faces. Dix nombres, une matrice symétrique. */
type Quadric = Float64Array;
/** En dessous, deux directions sont trop éloignées pour qu’une face passe de l’une à l’autre. */
const STRAIGHT = 0.2;
type Collapse = { from: number; to: number; cost: number };

/** Le même modèle avec moins de triangles, pour les copies vues de loin. Il garde sa silhouette et sa texture. */
export function farMesh(mesh: Pick<Mesh, 'vertices' | 'indices'>, share: number, name: string): Mesh {
  return new Mesh(mesh.vertices, simplify(mesh.vertices, mesh.indices, Math.floor((mesh.indices.length / 3) * share)), name);
}

/** Efface les arêtes une à une, la moins visible d’abord. Aucun sommet n’est créé : chaque coin en prend un qui existe déjà. */
export function simplify(vertices: Float32Array, indices: ArrayLike<number>, wanted: number): Uint32Array {
  const place = weld(vertices);
  const at = (point: number, axis: number): number => vertices[point * VERTEX_STRIDE + axis]!;
  const corners = Array.from(indices);
  const count = corners.length / 3;
  const alive = new Uint8Array(count).fill(1);
  const facesOf = new Map<number, Set<number>>();
  const quadrics = new Map<number, Quadric>();
  const spot = (corner: number): number => place[corners[corner]!]!;

  for (let face = 0; face < count; face += 1) {
    const points = [0, 1, 2].map((corner) => spot(face * 3 + corner));
    const normal = normalOf(points.map((point) => [at(point, 0), at(point, 1), at(point, 2)]));
    const quadric = planeQuadric(normal, points[0]!, at);
    points.forEach((point) => {
      facesOf.set(point, (facesOf.get(point) ?? new Set()).add(face));
      quadrics.set(point, sum(quadrics.get(point) ?? new Float64Array(10), quadric));
    });
  }

  const cost = (from: number, to: number): number => errorAt(sum(quadrics.get(from)!, quadrics.get(to)!), at(to, 0), at(to, 1), at(to, 2));
  const neighbours = (point: number): Set<number> => {
    const near = new Set<number>();
    for (const face of facesOf.get(point)!) for (let corner = 0; corner < 3; corner += 1) near.add(spot(face * 3 + corner));
    near.delete(point);
    return near;
  };
  const best = (from: number): Collapse | null => {
    if (onSeam(from)) return null;
    let found: Collapse | null = null;
    for (const to of neighbours(from)) {
      const price = cost(from, to);
      if ((!found || price < found.cost) && !folds(from, to) && !flips(from, to)) found = { from, to, cost: price };
    }
    return found;
  };
  /** Les sommets que prennent les coins de `from`, lus sur les faces que l’arête efface : la peinture continue. */
  const heirs = (from: number, to: number): { left: number; taken: number }[] =>
    [...facesOf.get(from)!].flatMap((face) => {
      const points = [0, 1, 2].map((corner) => spot(face * 3 + corner));
      if (!points.includes(to)) return [];
      return [{ left: corners[face * 3 + points.indexOf(from)]!, taken: corners[face * 3 + points.indexOf(to)]! }];
    });
  const heirOf = (vertex: number, known: readonly { left: number; taken: number }[]): number | undefined =>
    known.find(({ left }) => samePaint(vertices, vertex, left))?.taken;
  /** Sur une couture, un point reste : sans lui, la peinture d’un morceau déborderait sur le fond de la texture. */
  const onSeam = (point: number): boolean => {
    const own = [...facesOf.get(point)!].map((face) => corners[face * 3 + [0, 1, 2].find((corner) => spot(face * 3 + corner) === point)!]!);
    return own.some((vertex) => !samePaint(vertices, vertex, own[0]!));
  };
  /** Un voisin commun de trop, et deux faces se colleraient dos à dos : un pli, qui se verrait comme un trait. */
  const folds = (from: number, to: number): boolean => {
    const around = neighbours(to);
    const shared = [...neighbours(from)].filter((point) => around.has(point)).length;
    return shared > heirs(from, to).length;
  };
  /** Une face retournée se verrait comme un trou ; une face qui tourne le dos à son éclairage, comme un trait noir. */
  const flips = (from: number, to: number): boolean => {
    const known = heirs(from, to);
    for (const face of facesOf.get(from)!) {
      const points = [0, 1, 2].map((corner) => spot(face * 3 + corner));
      if (points.includes(to)) continue;
      const read = (point: number): number[] => [at(point, 0), at(point, 1), at(point, 2)];
      const before = normalOf(points.map(read));
      const after = normalOf(points.map((point) => read(point === from ? to : point)));
      if (dot(before, after) < STRAIGHT) return true;
      const lit = points.map((point, corner) => (point === from ? heirOf(corners[face * 3 + corner]!, known) : corners[face * 3 + corner]!));
      if (lit.some((vertex) => vertex !== undefined && dot(after, shadingNormal(vertices, vertex)) < STRAIGHT)) return true;
    }
    return false;
  };

  const choices = new Map<number, Collapse>();
  const choose = (point: number): void => {
    const choice = best(point);
    if (choice) choices.set(point, choice);
    else choices.delete(point);
  };
  for (const point of facesOf.keys()) choose(point);

  let left = count;
  while (left > wanted) {
    let next: Collapse | null = null;
    for (const choice of choices.values()) if (!next || choice.cost < next.cost) next = choice;
    if (!next) break;
    const { from, to } = next;
    const touched = neighbours(from);
    const known = heirs(from, to);
    for (const face of facesOf.get(from)!) {
      const points = [0, 1, 2].map((corner) => spot(face * 3 + corner));
      if (points.includes(to)) {
        alive[face] = 0;
        left -= 1;
        for (const point of points) if (point !== from) facesOf.get(point)!.delete(face);
        continue;
      }
      const corner = face * 3 + points.indexOf(from);
      corners[corner] = heirOf(corners[corner]!, known)!;
      facesOf.get(to)!.add(face);
    }
    quadrics.set(to, sum(quadrics.get(from)!, quadrics.get(to)!));
    facesOf.delete(from);
    choices.delete(from);
    for (const point of touched) {
      if (facesOf.get(point)!.size > 0) choose(point);
      else choices.delete(point);
    }
  }
  return Uint32Array.from(corners.filter((_, corner) => alive[Math.floor(corner / 3)]));
}

/** La même place dans la texture, donc le même morceau de peinture. */
function samePaint(vertices: Float32Array, one: number, other: number): boolean {
  return [3, 4].every((axis) => Math.abs(vertices[one * VERTEX_STRIDE + axis]! - vertices[other * VERTEX_STRIDE + axis]!) < 1e-3);
}

function dot(a: ArrayLike<number>, b: ArrayLike<number>): number {
  return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
}

function shadingNormal(vertices: Float32Array, vertex: number): Float32Array {
  return vertices.subarray(vertex * VERTEX_STRIDE + 7, vertex * VERTEX_STRIDE + 10);
}

function normalOf([a, b, c]: number[][]): number[] {
  const [ux, uy, uz] = [b![0]! - a![0]!, b![1]! - a![1]!, b![2]! - a![2]!];
  const [vx, vy, vz] = [c![0]! - a![0]!, c![1]! - a![1]!, c![2]! - a![2]!];
  const normal = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  const length = Math.hypot(...normal) || 1;
  return normal.map((value) => value / length);
}

function planeQuadric([a, b, c]: number[], point: number, at: (point: number, axis: number) => number): Quadric {
  const d = -(a! * at(point, 0) + b! * at(point, 1) + c! * at(point, 2));
  return Float64Array.of(a! * a!, a! * b!, a! * c!, a! * d, b! * b!, b! * c!, b! * d, c! * c!, c! * d, d * d);
}

function sum(one: Quadric, other: Quadric): Quadric {
  return one.map((value, index) => value + other[index]!);
}

function errorAt(q: Quadric, x: number, y: number, z: number): number {
  return q[0]! * x * x + 2 * q[1]! * x * y + 2 * q[2]! * x * z + 2 * q[3]! * x + q[4]! * y * y + 2 * q[5]! * y * z + 2 * q[6]! * y + q[7]! * z * z + 2 * q[8]! * z + q[9]!;
}
