import { Mesh } from '@naanouff/w3dts-core';
import type { Print } from '../footprints';
import { linear, type Rgb } from '../sets/kit';
import { VERTEX_STRIDE, writeVertex, type Triple } from './groundShape';

const SNOW: Rgb = [0.86, 0.88, 0.91];
const WALL: Rgb = [0.42, 0.47, 0.56];
const FLOOR: Rgb = [0.6, 0.65, 0.73];

/**
 * Les anneaux d’une empreinte, du bourrelet vers le fond : de combien elle déborde de la semelle, sa hauteur, sa teinte.
 * Le sol cacherait un vrai creux : c’est la neige repoussée qui monte, et l’ombre qui creuse.
 */
const RINGS: ReadonlyArray<readonly [grow: number, lift: number, color: Rgb]> = [
  [0.05, -0.012, SNOW],
  [0.012, 0.014, SNOW],
  [0.004, 0.013, SNOW],
  [-0.006, 0.008, WALL],
  [-0.03, 0.006, FLOOR],
];
const AROUND = 22;
const LENGTH = 0.3;

/** Le contour d’une semelle, de 0 à 1 tout autour : le talon étroit, l’avant plus large. */
function sole(turn: number, grow: number): readonly [number, number] {
  const angle = turn * Math.PI * 2;
  const along = Math.cos(angle);
  const half = 0.052 + 0.014 * along - 0.012 * Math.exp(-(((along + 0.15) / 0.3) ** 2));
  return [along * (LENGTH / 2 + grow), Math.sin(angle) * (half + grow)];
}

/** Des empreintes de pas posées sur la neige, d’un seul tenant. */
export function printMesh(name: string, prints: readonly Print[], ground: (x: number, z: number) => number): Mesh {
  const vertices: number[] = [];
  const indices: number[] = [];
  const add = (at: Triple, normal: Triple, color: Rgb): number => {
    const index = vertices.length / VERTEX_STRIDE;
    writeVertex(vertices, index, at, normal, [0, 0], linear(color));
    return index;
  };
  for (const { x, z, yaw } of prints) {
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    // `yaw` à zéro : la pointe vers +z, comme les acteurs.
    const world = (along: number, aside: number, lift: number): Triple => {
      const [wx, wz] = [x + along * sin + aside * cos, z + along * cos - aside * sin];
      return [wx, ground(wx, wz) + lift, wz];
    };
    const start = vertices.length / VERTEX_STRIDE;
    for (const [grow, lift, color] of RINGS) {
      for (let step = 0; step < AROUND; step += 1) {
        const [along, aside] = sole(step / AROUND, grow);
        add(world(along, aside, lift), [0, 1, 0], color);
      }
    }
    const middle = add(world(0, 0, 0.006), [0, 1, 0], FLOOR);
    for (let step = 0; step < AROUND; step += 1) {
      const next = (step + 1) % AROUND;
      for (let ring = 1; ring < RINGS.length; ring += 1) {
        const [out, inside] = [start + (ring - 1) * AROUND, start + ring * AROUND];
        indices.push(out + step, out + next, inside + step, inside + step, out + next, inside + next);
      }
      const last = start + (RINGS.length - 1) * AROUND;
      indices.push(last + step, last + next, middle);
    }
  }
  return new Mesh(new Float32Array(vertices), new Uint32Array(indices), name);
}
