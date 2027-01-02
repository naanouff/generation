import { Mesh, TextureLoader } from '@naanouff/w3dts-core';
import type { CropStage } from '../../game/model/crops';
import { edgeAt, FIELD_RADIUS, FURROW, furrowCrest } from './fieldSoil';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

const SPACING = 0.16;
const BLADES = 4;
/** Rien ne pousse tout au bord : le champ garde son ourlet de terre. */
const MARGIN = 0.25;
/** Du vert au blond, en colonnes ; du pied à l’épi, en lignes. */
const GREEN = { foot: [92, 132, 48], tip: [164, 204, 84] };
const STRAW = { foot: [184, 142, 72], tip: [242, 206, 120] };
const SHADES = 16;

/** Les brins du champ, en coordonnées du monde, plantés sur la crête des sillons. */
export function fieldCropMesh(field: ValleyHeightfield, { x, z }: { x: number; z: number }, { name, height, ripeness }: CropStage): Mesh {
  const vertices: number[] = [];
  const indices: number[] = [];
  const shade = (ripeness * (SHADES - 1) + 0.5) / SHADES;
  const point = (px: number, py: number, pz: number, rise: number, nx: number, nz: number): number => {
    const length = Math.hypot(nx, 1, nz);
    vertices.push(px, py, pz, shade, rise, 0, 0, nx / length, 1 / length, nz / length, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1);
    return vertices.length / 20 - 1;
  };
  const eared = name === 'tall' || name === 'dry';
  // Les tiges sèches penchent toutes un peu du même côté, comme couchées par le vent.
  const lean = name === 'dry' ? 0.3 : name === 'stubble' ? 0.15 : 0.08;
  for (let row = Math.ceil((z - FIELD_RADIUS) / FURROW); furrowCrest(row) < z + FIELD_RADIUS; row += 1) {
    for (let column = 0; column * SPACING < 2 * FIELD_RADIUS; column += 1) {
      const pz = furrowCrest(row) + (chance(row, column, 1) - 0.5) * 0.1;
      const px = x - FIELD_RADIUS + (column + chance(row, column, 2) * 0.7) * SPACING;
      if (Math.hypot(px - x, pz - z) > edgeAt(px - x, pz - z) - MARGIN) continue;
      const ground = sampleValleyHeight(field, px, pz) + 0.08;
      for (let blade = 0; blade < BLADES; blade += 1) {
        const seed = column * BLADES + blade;
        const angle = (blade / BLADES + chance(row, seed, 3) * 0.3) * Math.PI * 2;
        const [dx, dz] = [Math.cos(angle), Math.sin(angle)];
        const tall = height * (0.75 + chance(row, seed, 4) * 0.35);
        const half = 0.016 + tall * 0.022;
        const out = tall * (0.12 + chance(row, seed, 5) * 0.16);
        const [footX, footZ] = [px + dx * 0.02, pz + dz * 0.02];
        const [tipX, tipZ] = [footX + dx * out + lean * tall, footZ + dz * out];
        const first = point(footX - dz * half, ground - 0.05, footZ + dx * half, 0.05, dx, dz);
        point(footX + dz * half, ground - 0.05, footZ - dx * half, 0.05, dx, dz);
        point(tipX - dz * half * 0.5, ground + tall, tipZ + dx * half * 0.5, 0.75, dx, dz);
        point(tipX + dz * half * 0.5, ground + tall, tipZ - dx * half * 0.5, 0.75, dx, dz);
        indices.push(first, first + 1, first + 2, first + 1, first + 3, first + 2);
        if (!eared) continue;
        const ear = point(tipX, ground + tall * 0.94, tipZ, 0.8, dx, dz);
        point(tipX - dz * 0.04, ground + tall + 0.05, tipZ + dx * 0.04, 0.95, dx, dz);
        point(tipX + dz * 0.04, ground + tall + 0.05, tipZ - dx * 0.04, 0.95, dx, dz);
        point(tipX + lean * 0.05, ground + tall + 0.13, tipZ, 0.95, dx, dz);
        indices.push(ear, ear + 2, ear + 1, ear + 1, ear + 2, ear + 3);
      }
    }
  }
  return new Mesh(new Float32Array(vertices), new Uint32Array(indices), `field-crop-${x},${z},${name},${height}`);
}

/** Une petite image peinte ici : du vert au blond, du pied à l’épi. */
export async function cropTexture(device: GPUDevice): Promise<GPUTexture> {
  const pixels = new Uint8ClampedArray(SHADES * SHADES * 4);
  for (let row = 0; row < SHADES; row += 1) {
    for (let column = 0; column < SHADES; column += 1) {
      const [ripe, rise] = [column / (SHADES - 1), row / (SHADES - 1)];
      for (let channel = 0; channel < 3; channel += 1) {
        const green = GREEN.foot[channel]! + (GREEN.tip[channel]! - GREEN.foot[channel]!) * rise;
        const straw = STRAW.foot[channel]! + (STRAW.tip[channel]! - STRAW.foot[channel]!) * rise;
        pixels[(row * SHADES + column) * 4 + channel] = green + (straw - green) * ripe;
      }
      pixels[(row * SHADES + column) * 4 + 3] = 255;
    }
  }
  const bitmap = await createImageBitmap(new ImageData(pixels, SHADES, SHADES));
  const { texture } = TextureLoader.fromImageBitmap(device, bitmap, { flipY: false });
  bitmap.close();
  return texture;
}

/** Un nombre de 0 à 1, toujours le même pour le même brin. */
function chance(row: number, column: number, salt: number): number {
  const wave = Math.sin(row * 127.1 + column * 311.7 + salt * 74.7) * 43758.5453;
  return wave - Math.floor(wave);
}
