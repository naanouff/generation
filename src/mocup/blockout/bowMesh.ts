import { Mesh } from '@naanouff/w3dts-core';

const STRIDE = 20;
const SIDES = 6;

type Point = readonly [x: number, y: number];

/** Arc dans le plan XY : poignée à l’origine, ventre vers +X, corde côté archer. */
const STAVE: readonly Point[] = [
  [-0.17, -0.56],
  [-0.1, -0.42],
  [-0.03, -0.22],
  [0, 0],
  [-0.03, 0.22],
  [-0.1, 0.42],
  [-0.17, 0.56],
];
const STRING: readonly Point[] = [STAVE[0]!, STAVE[STAVE.length - 1]!];

export function createBowMesh(): Mesh {
  const vertices: number[] = [];
  const indices: number[] = [];
  addTube(vertices, indices, STAVE, 0.017);
  addTube(vertices, indices, STRING, 0.004);
  return new Mesh(new Float32Array(vertices), new Uint32Array(indices), 'bow');
}

function addTube(vertices: number[], indices: number[], path: readonly Point[], radius: number): void {
  const first = vertices.length / STRIDE;
  path.forEach(([x, y], ring) => {
    const [px, py] = path[Math.max(0, ring - 1)]!;
    const [nx, ny] = path[Math.min(path.length - 1, ring + 1)]!;
    const length = Math.hypot(nx - px, ny - py);
    const across = [(ny - py) / length, -(nx - px) / length] as const;
    for (let side = 0; side < SIDES; side += 1) {
      const angle = (side / SIDES) * Math.PI * 2;
      const normal = [across[0] * Math.cos(angle), across[1] * Math.cos(angle), Math.sin(angle)] as const;
      const vertex = new Array<number>(STRIDE).fill(0);
      vertex[0] = x + normal[0] * radius;
      vertex[1] = y + normal[1] * radius;
      vertex[2] = normal[2] * radius;
      vertex[3] = side / SIDES;
      vertex[4] = ring / (path.length - 1);
      vertex.splice(7, 3, ...normal);
      vertex[10] = 1;
      vertex.fill(1, 16, 20);
      vertices.push(...vertex);
    }
  });
  for (let ring = 0; ring < path.length - 1; ring += 1) {
    for (let side = 0; side < SIDES; side += 1) {
      const a = first + ring * SIDES + side;
      const b = first + ring * SIDES + ((side + 1) % SIDES);
      indices.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
    }
  }
}
