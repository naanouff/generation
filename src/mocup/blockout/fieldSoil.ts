import { Mesh } from '@naanouff/w3dts-core';
import { BALANCE } from '../../game/balance';
import type { StructureInstance } from '../../game/model/campPreset';
import { structureDef } from '../../game/model/structures';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

/** L’image montre dix sillons : posée sur 4 m, un sillon fait 40 cm. */
const IMAGE_METRES = 4;
export const FURROW = 0.4;
/** Où tombe la crête dans un sillon de l’image. */
const CREST = 0.12;
const RIDGE = 0.045;
const LIFT = 0.06;
const RADIUS = BALANCE.clearedLandRadius - 0.35;
export const FIELD_RADIUS = RADIUS;
const WOBBLE = 0.14;
const ROW = 0.1;
const COLUMNS = 24;
const SHARES = 8;

/** La crête d’un sillon, dans la largeur de la vallée. */
export function furrowCrest(row: number): number {
  return (row + CREST) * FURROW;
}

/** La part du champ déjà semée, par huitièmes : le sol ne se refait pas à chaque image. */
export function sownShare({ kind, state, buildPoints = 0 }: StructureInstance): number {
  if (state === 'standing') return 1;
  return Math.floor((buildPoints / structureDef(kind)!.constructible!.buildPoints) * SHARES + 1e-6) / SHARES;
}

/** La terre labourée, en coordonnées du monde. Elle suit le relief et gagne sillon par sillon. */
export function fieldSoilMesh(field: ValleyHeightfield, { x, z }: { x: number; z: number }, share: number): Mesh {
  const rows = Math.max(1, Math.round((2 * RADIUS * share) / ROW));
  const heightAt = (px: number, pz: number): number => {
    const [dx, dz] = [px - x, pz - z];
    // Le bord rentre dans la terre : pas de marche tout autour du champ.
    const inside = Math.min(1, Math.max(0, (edgeAt(dx, dz) - Math.hypot(dx, dz)) / 0.35));
    const crest = Math.cos((pz / FURROW - CREST) * Math.PI * 2) * RIDGE;
    return sampleValleyHeight(field, px, pz) + (LIFT + crest + 0.05) * inside - 0.05;
  };
  const vertices: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row <= rows; row += 1) {
    const dz = -RADIUS + row * ROW;
    const half = Math.sqrt(Math.max(0, RADIUS ** 2 - dz ** 2));
    for (let column = 0; column <= COLUMNS; column += 1) {
      const side = (column / COLUMNS) * 2 - 1;
      const reach = edgeAt(side * half, dz) / RADIUS;
      const [px, pz] = [x + side * half * reach, z + dz * reach];
      const slopeX = (heightAt(px + 0.05, pz) - heightAt(px - 0.05, pz)) / 0.1;
      const slopeZ = (heightAt(px, pz + 0.05) - heightAt(px, pz - 0.05)) / 0.1;
      const length = Math.hypot(slopeX, 1, slopeZ);
      vertices.push(px, heightAt(px, pz), pz, px / IMAGE_METRES, pz / IMAGE_METRES, 0, 0);
      vertices.push(-slopeX / length, 1 / length, -slopeZ / length, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1);
      if (row === rows || column === COLUMNS) continue;
      const corner = row * (COLUMNS + 1) + column;
      const below = corner + COLUMNS + 1;
      indices.push(corner, below, corner + 1, corner + 1, below, below + 1);
    }
  }
  return new Mesh(new Float32Array(vertices), new Uint32Array(indices), `field-soil-${x},${z},${share}`);
}

/** Un bord un peu irrégulier, tracé à la main plutôt qu’au compas. */
export function edgeAt(dx: number, dz: number): number {
  const angle = Math.atan2(dx, dz);
  return RADIUS + (Math.sin(angle * 3 + 0.8) * 0.6 + Math.sin(angle * 7) * 0.4) * WOBBLE;
}
