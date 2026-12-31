import { describe, expect, it } from 'vitest';
import { HIDES } from '../../src/cinematic/sets/hutInterior';
import type { Placed } from '../../src/cinematic/sets/kit';
import { MOUNTAIN_CAMP } from '../../src/cinematic/sets/mountainCamp';
import { TORRENT_SLOPE, torrentLevel } from '../../src/cinematic/sets/torrentSlope';
import { gridLine, VERTEX_STRIDE } from '../../src/cinematic/stage/islandMesh';
import { printMesh } from '../../src/cinematic/stage/printMesh';

const flat = (): number => 0;
const heights = (vertices: Float32Array): number[] => Array.from({ length: vertices.length / VERTEX_STRIDE }, (_, index) => vertices[index * VERTEX_STRIDE + 1]!);

describe('ground details of the close shots', () => {
  it('tightens the ground grid around the camera, without folding it', () => {
    const line = gridLine(1000, 481, { at: 6, fine: 0.09 });
    const steps = Array.from({ length: line.length - 1 }, (_, index) => line[index + 1]! - line[index]!);
    expect(Math.min(...steps)).toBeGreaterThan(0);
    const near = line.findIndex((x) => x > 6);
    expect(steps[near]).toBeLessThan(0.25);
    expect([line[1], line[481]]).toEqual([-500, 500]);
  });

  it('covers the floor of the hut with hides, but not the hearth', () => {
    expect(HIDES.length).toBeGreaterThanOrEqual(8);
    // L’emprise au sol de chaque modèle, pour un mètre de hauteur.
    const spread: Partial<Record<Placed['model'], readonly [number, number]>> = { aurochsHide: [12.5, 15.7], deerHide: [14, 17.9], sheepHide: [12.6, 11.2] };
    for (const { model, x, z, yaw, height } of HIDES) {
      const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
      const away = [Math.abs(-x * cos + z * sin), Math.abs(-x * sin - z * cos)] as const;
      const half = spread[model]!.map((side) => (side * height) / 2) as [number, number];
      const gap = Math.hypot(Math.max(0, away[0] - half[0]), Math.max(0, away[1] - half[1]));
      expect(gap, `${model} ${x} ${z}`).toBeGreaterThan(0.3);
    }
  });

  it('leaves footprints an adult could make, one foot after the other', () => {
    const prints = MOUNTAIN_CAMP.scenery!.prints!;
    expect(prints.length).toBeGreaterThan(60);
    const gaps = prints.slice(1).map((print, index) => Math.hypot(print.x - prints[index]!.x, print.z - prints[index]!.z));
    expect(gaps.filter((gap) => gap > 0.45 && gap < 0.95).length).toBeGreaterThan(gaps.length * 0.85);
    const { vertices, indices } = printMesh('print', [{ x: 0, z: 0, yaw: 0 }], flat);
    expect(Math.max(...heights(vertices))).toBeLessThan(0.03);
    expect(Math.max(...indices)).toBeLessThan(vertices.length / VERTEX_STRIDE);
  });

  it('shows a path that runs down the valley, above the ground', () => {
    const { trail } = TORRENT_SLOPE.scenery!;
    expect(Math.hypot(trail!.at(-1)!.x, trail!.at(-1)!.z)).toBeGreaterThan(300);
    for (const { x, y, z } of trail!) expect(y).toBeGreaterThan(TORRENT_SLOPE.island!.height(x, z));
  });

  it('throws spray at the foot of the falls, on the water', () => {
    for (const { x, y } of TORRENT_SLOPE.scenery!.sprays!) {
      expect(Math.abs(y - torrentLevel(x))).toBeLessThan(0.3);
      expect(torrentLevel(x + 2) - torrentLevel(x)).toBeGreaterThan(2);
    }
  });
});
