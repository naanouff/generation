import { Mesh } from '@naanouff/w3dts-core';
import { writeVertex } from '../../mocup/blockout/grassMesh';
import type { Rgb } from '../sets/kit';
import { VERTEX_STRIDE } from './islandMesh';

const STALKS = 3;
const GRAINS = 9;
const STALK_WIDTH = 0.01;
const GRAIN = { length: 0.075, width: 0.02 };
/** L’épi occupe le haut de la tige. */
const EAR_FROM = 0.68;
const STALK_COLOR: Rgb = [0.85, 0.9, 0.8];
const GRAIN_COLOR: Rgb = [1.15, 1.08, 0.95];

type Point = readonly [number, number, number];

/** Des graminées montées en épi, hautes de 1 : des tiges fines qui penchent, et leurs grains en arête de poisson. */
export function createEarMesh(): Mesh {
  const vertices: number[] = [];
  const indices: number[] = [];
  const leaf = (points: readonly Point[], color: Rgb): void => {
    const first = vertices.length / VERTEX_STRIDE;
    for (const [x, y, z] of points) {
      const vertex = new Float32Array(VERTEX_STRIDE);
      writeVertex(vertex, 0, x, y, z, x, 1, z, color);
      vertices.push(...vertex);
    }
    for (let index = 2; index < points.length; index += 1) indices.push(first, first + index - 1, first + index);
  };
  for (let stalk = 0; stalk < STALKS; stalk += 1) {
    const angle = (stalk * Math.PI * 2) / STALKS + 0.4;
    const tall = 1 - stalk * 0.14;
    const [outX, outZ] = [Math.cos(angle), Math.sin(angle)];
    const at = (share: number): Point => {
      const reach = 0.03 + 0.24 * share * share;
      return [outX * reach, share * tall, outZ * reach];
    };
    // Deux plans croisés : la tige et ses grains se voient de tous les côtés.
    for (const [sideX, sideZ] of [[outX, outZ], [-outZ, outX]] as const) {
      const off = ([x, y, z]: Point, aside: number, up = 0): Point => [x + sideX * aside, y + up, z + sideZ * aside];
      for (const [from, to] of [[0, 0.4], [0.4, 0.75], [0.75, 1]] as const) {
        leaf([off(at(from), -STALK_WIDTH / 2), off(at(from), STALK_WIDTH / 2), off(at(to), STALK_WIDTH / 2), off(at(to), -STALK_WIDTH / 2)], STALK_COLOR);
      }
      for (let grain = 0; grain < GRAINS; grain += 1) {
        const foot = at(EAR_FROM + ((1 - EAR_FROM) * grain) / (GRAINS - 1));
        const [side, long] = [grain % 2 ? 1 : -1, GRAIN.length * (1 - grain / (GRAINS * 2.2))];
        leaf([foot, off(foot, side * GRAIN.width * 1.3, long * 0.4), off(foot, side * GRAIN.width, long), off(foot, side * GRAIN.width * 0.1, long * 0.55)], GRAIN_COLOR);
      }
    }
  }
  return new Mesh(new Float32Array(vertices), new Uint32Array(indices), 'set-ears');
}
