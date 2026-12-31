import { describe, expect, it } from 'vitest';
import { HUT_INTERIOR } from '../../src/cinematic/sets/hutInterior';
import { MOUNTAIN_CAMP } from '../../src/cinematic/sets/mountainCamp';
import { TORRENT_SLOPE, torrentLevel } from '../../src/cinematic/sets/torrentSlope';
import { gridLine, VERTEX_STRIDE } from '../../src/cinematic/stage/islandMesh';
import { peltDepth, peltMesh } from '../../src/cinematic/stage/peltMesh';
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

  it('lays furry hides on the floor of the hut', () => {
    expect(HUT_INTERIOR.scenery!.pelts!.length).toBeGreaterThanOrEqual(8);
    // Aucune peau ne touche le foyer.
    for (const { x, z, yaw, length } of HUT_INTERIOR.scenery!.pelts!) {
      const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
      for (let turn = 0; turn < 6.28; turn += 0.2) {
        const [dx, dz] = [Math.cos(turn) * 0.4 - x, Math.sin(turn) * 0.4 - z];
        expect(peltDepth((dx * cos - dz * sin) / length, (dx * sin + dz * cos) / length)).toBeLessThan(0);
      }
    }
    expect(peltDepth(0, 0)).toBeGreaterThan(0.1);
    expect(peltDepth(0, 0.6)).toBeLessThan(0);
    const tops = heights(peltMesh('hide', HUT_INTERIOR.scenery!.pelts![0]!, flat).vertices);
    expect(Math.min(...tops)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...tops)).toBeLessThan(0.15);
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
