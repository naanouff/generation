import { describe, expect, it } from 'vitest';
import { HIDES } from '../../src/cinematic/sets/hutInterior';
import { readFileSync } from 'node:fs';
import { evaluateActor } from '../../src/cinematic/evaluate';
import { stepsBehind } from '../../src/cinematic/footprints';
import { parseSequence } from '../../src/cinematic/sequence';
import { insideCliff, MODELS, type Placed } from '../../src/cinematic/sets/kit';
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

  it('leaves footprints only behind Awa in shot 3, one foot after the other', () => {
    const read = parseSequence(JSON.parse(readFileSync('cinematics/intro.sequence.json', 'utf8')));
    if (!read.ok) throw new Error('unreadable intro');
    const shot = read.sequence.shots.find(({ id }) => id === 'intro-03')!;
    const at = (id: 'awa' | 'tor', local: number) => stepsBehind(shot.actors[id], evaluateActor(shot.actors[id], local)!.distance, 0);
    expect(MOUNTAIN_CAMP.scenery!.prints).toBe(true);
    expect([at('tor', 7).length, at('awa', 1.5).length]).toEqual([0, 0]);
    expect(at('awa', 3).length).toBeGreaterThan(0);
    const walked = at('awa', 7);
    expect(walked.length).toBeGreaterThan(at('awa', 3).length);
    const gaps = walked.slice(1).map((print, index) => Math.hypot(print.x - walked[index]!.x, print.z - walked[index]!.z));
    for (const gap of gaps) expect(Math.abs(gap - 0.68)).toBeLessThan(0.1);
    const { vertices, indices } = printMesh('print', [{ x: 0, z: 0, yaw: 0 }], flat);
    expect(Math.max(...heights(vertices))).toBeLessThan(0.03);
    expect(Math.max(...indices)).toBeLessThan(vertices.length / VERTEX_STRIDE);
  });

  it.each([
    ['camp', MOUNTAIN_CAMP],
    ['torrent', TORRENT_SLOPE],
  ])('keeps the branches of the firs out of the cliffs of the %s', (_, set) => {
    const props = set.island!.props;
    const walls = props.filter(({ model }) => model === MODELS.cliff);
    const firs = [...props, ...set.scenery!.forest!].filter(({ model }) => model === MODELS.fir || model === 'fir');
    expect([walls.length > 2, firs.length > 150]).toEqual([true, true]);
    for (const { x, z, height } of firs) expect(walls.some((wall) => insideCliff(x, z, [wall.x, wall.z, wall.yaw, wall.height], height * 0.34)), `${x} ${z}`).toBe(false);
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
