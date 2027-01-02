import { Mesh } from '@naanouff/w3dts-core';
import { writeVertex } from '../../mocup/blockout/grassMesh';
import { seeded, type Rgb } from '../sets/kit';
import { VERTEX_STRIDE } from './groundShape';

export type Point = readonly [number, number, number];
/** Une surface pleine : ses points dans l’ordre du contour. */
type Leaf = (points: readonly Point[], color: Rgb) => void;

/** Une petite plante faite de surfaces pleines, vue de tous les côtés. */
export function plantMesh(name: string, draw: (leaf: Leaf) => void): Mesh {
  const vertices: number[] = [];
  const indices: number[] = [];
  draw((points, color) => {
    const first = vertices.length / VERTEX_STRIDE;
    for (const [x, y, z] of points) {
      const vertex = new Float32Array(VERTEX_STRIDE);
      writeVertex(vertex, 0, x, y, z, x, 1, z, color);
      vertices.push(...vertex);
    }
    for (let index = 2; index < points.length; index += 1) indices.push(first, first + index - 1, first + index);
  });
  return new Mesh(new Float32Array(vertices), new Uint32Array(indices), name);
}

const BLADES = 10;
const [BLADE_FOOT, BLADE_TIP]: [Rgb, Rgb] = [[0.62, 0.68, 0.55], [1.12, 1.15, 1]];
/** Une motte d’herbe rase, haute de `tallest` : des brins fins, chacun courbé de son côté. */
export function createLawnMesh(tallest = 1): Mesh {
  return plantMesh('set-lawn', (leaf) => {
    const random = seeded(7);
    for (let blade = 0; blade < BLADES; blade += 1) {
      const [around, away] = [random() * Math.PI * 2, Math.sqrt(random()) * 0.6];
      const [turn, tall, bow] = [random() * Math.PI * 2, 0.55 + random() * 0.45, 0.15 + random() * 0.25];
      const at = (share: number, side: number): Point => {
        const [out, wide] = [bow * share * share, 0.08 * (1 - share * 0.35) * side];
        return [
          Math.cos(around) * away + Math.cos(turn) * out - Math.sin(turn) * wide,
          tallest * tall * share,
          Math.sin(around) * away + Math.sin(turn) * out + Math.cos(turn) * wide,
        ];
      };
      leaf([at(0, -1), at(0, 1), at(0.55, 1), at(0.55, -1)], BLADE_FOOT);
      leaf([at(0.55, -1), at(0.55, 1), at(1, 0)], BLADE_TIP);
    }
  });
}

const STEM: Rgb = [0.16, 0.3, 0.09];
const LEAF: Rgb = [0.1, 0.25, 0.06];
const LEAF_LIGHT: Rgb = [0.15, 0.32, 0.09];
const WHITE: Rgb = [0.92, 0.92, 0.9];
const YELLOW: Rgb = [0.95, 0.6, 0.02];
const GOLD: Rgb = [0.85, 0.42, 0.01];

const turned = (angle: number, out: number, up: number, aside = 0): Point => [
  Math.cos(angle) * out - Math.sin(angle) * aside,
  up,
  Math.sin(angle) * out + Math.cos(angle) * aside,
];

/** Une tige penchée, en deux plans croisés, jusqu’au pied de la fleur. */
function stem(leaf: Leaf, lean: number, tall: number, width: number): void {
  for (const [x, z] of [[1, 0], [0, 1]] as const) {
    leaf([[-x * width, 0, -z * width], [x * width, 0, z * width], [lean + x * width * 0.8, tall, z * width * 0.8], [lean - x * width * 0.8, tall, -z * width * 0.8]], STEM);
  }
}

/** Un rang de pétales autour du cœur. `rise` : de combien leur bout monte. */
function petals(leaf: Leaf, count: number, center: Point, { from, to, width, rise, offset }: { from: number; to: number; width: number; rise: number; offset: number }, color: Rgb): void {
  for (let index = 0; index < count; index += 1) {
    const angle = ((index + offset) / count) * Math.PI * 2;
    const at = (out: number, aside: number): Point => {
      const [x, y, z] = turned(angle, out, ((out - from) / (to - from)) * rise, aside);
      return [center[0] + x, center[1] + y, center[2] + z];
    };
    const long = to - from;
    leaf([at(from, -width * 0.3), at(from + long * 0.6, -width / 2), at(to - long * 0.06, -width * 0.32), at(to, 0), at(to - long * 0.06, width * 0.32), at(from + long * 0.6, width / 2), at(from, width * 0.3)], color);
  }
}

/** Un petit dôme : le cœur d’une fleur. */
function dome(leaf: Leaf, [x, y, z]: Point, radius: number, tall: number, color: Rgb): void {
  const SIDES = 9;
  for (let side = 0; side < SIDES; side += 1) {
    const [a, b] = [(side / SIDES) * Math.PI * 2, ((side + 1) / SIDES) * Math.PI * 2];
    const at = (angle: number, share: number, up: number): Point => [x + Math.cos(angle) * radius * share, y + tall * up, z + Math.sin(angle) * radius * share];
    leaf([at(a, 1, 0), at(b, 1, 0), at(b, 0.6, 0.8), at(a, 0.6, 0.8)], GOLD);
    leaf([at(a, 0.6, 0.8), at(b, 0.6, 0.8), [x, y + tall, z]], color);
  }
}

/** Une pâquerette, haute de 1 : un cœur jaune, deux rangs de pétales blancs, et des feuilles rondes au ras du sol. */
export function createDaisyMesh(): Mesh {
  return plantMesh('set-daisy', (leaf) => {
    const head: Point = [0.1, 0.92, 0];
    for (let index = 0; index < 6; index += 1) {
      const angle = index * 1.05 + 0.3;
      leaf([turned(angle, 0, 0.03), turned(angle, 0.2, 0.1, -0.03), turned(angle, 0.33, 0.12, -0.075), turned(angle, 0.42, 0.09), turned(angle, 0.33, 0.12, 0.075), turned(angle, 0.2, 0.1, 0.03)], index % 2 ? LEAF : LEAF_LIGHT);
    }
    stem(leaf, head[0], head[1], 0.018);
    petals(leaf, 13, [head[0], head[1] - 0.012, head[2]], { from: 0.05, to: 0.235, width: 0.075, rise: 0.02, offset: 0 }, [0.78, 0.78, 0.77]);
    petals(leaf, 13, head, { from: 0.05, to: 0.22, width: 0.07, rise: 0.045, offset: 0.5 }, WHITE);
    dome(leaf, head, 0.075, 0.05, YELLOW);
  });
}

/** Les dents d’une feuille de pissenlit : sa demi-largeur, du pied à la pointe. */
const TEETH = [0.02, 0.05, 0.025, 0.09, 0.035, 0.12, 0.045, 0.14, 0.06, 0.1, 0] as const;
/** Un pissenlit, haut de 1 : une rosette de feuilles dentées, et une fleur jaune aux pétales serrés. */
export function createDandelionMesh(): Mesh {
  return plantMesh('set-dandelion', (leaf) => {
    for (let index = 0; index < 8; index += 1) {
      const angle = index * 0.785 + (index % 3) * 0.13;
      const long = 0.75 + (index % 3) * 0.12;
      const at = (step: number, side: number): Point => {
        const share = step / (TEETH.length - 1);
        return turned(angle, 0.04 + share * long, 0.05 + 0.42 * share * (1 - share) + 0.04 * (index % 2), side * TEETH[step]!);
      };
      for (let step = 0; step < TEETH.length - 1; step += 1) {
        leaf([at(step, -1), at(step + 1, -1), at(step + 1, 1), at(step, 1)], index % 2 ? LEAF : LEAF_LIGHT);
      }
    }
    const head: Point = [0.08, 0.86, 0];
    stem(leaf, head[0], head[1], 0.022);
    for (const [count, to, up, color] of [[20, 0.25, 0, GOLD], [17, 0.21, 0.03, YELLOW], [13, 0.15, 0.06, YELLOW], [8, 0.085, 0.085, GOLD]] as const) {
      petals(leaf, count, [head[0], head[1] + up, head[2]], { from: 0.01, to, width: 0.05, rise: 0.05, offset: up * 10 }, color);
    }
  });
}
