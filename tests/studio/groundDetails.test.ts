import { describe, expect, it } from 'vitest';
import { HIDES } from '../../src/cinematic/sets/hutInterior';
import { readFileSync } from 'node:fs';
import { evaluateActor } from '../../src/cinematic/evaluate';
import { stepsBehind } from '../../src/cinematic/footprints';
import { parseSequence } from '../../src/cinematic/sequence';
import { insideCliff, MODELS, type Placed } from '../../src/cinematic/sets/kit';
import { MOUNTAIN_CAMP } from '../../src/cinematic/sets/mountainCamp';
import { FALLS, LANDING, lowestSeat, STONES, TORRENT_SLOPE, torrentLevel, trailAxis } from '../../src/cinematic/sets/torrentSlope';
import { gridLine, VERTEX_STRIDE } from '../../src/cinematic/stage/groundShape';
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

  it('winds the trail in an S up to the ford', () => {
    const bends = Array.from({ length: 28 }, (_, x) => Math.sign(trailAxis(x + 1) - trailAxis(x)));
    expect(bends.filter((side, index) => index > 0 && side !== bends[index - 1]).length).toBeGreaterThanOrEqual(2);
  });

  it('lets the actors ford the brook from stone to stone, dry, without a step in the air', () => {
    const { footing, island, scenery } = TORRENT_SLOPE;
    const [, brook] = scenery!.streams!;
    for (const { x, z } of [...STONES, LANDING]) {
      const water = Math.max(...brook!.filter((point) => Math.hypot(point.x - x, point.z - z) < 1).map(({ y }) => y), -9);
      expect(footing!(x, z)).toBeGreaterThan(Math.max(water, island!.height(x, z)));
    }
    for (let x = -4; x < 8; x += 0.05) expect(Math.abs(footing!(x + 0.05, trailAxis(x + 0.05)) - footing!(x, trailAxis(x))), `${x}`).toBeLessThan(0.08);
  });

  it('leaves no rock of the torrent hanging in the air', () => {
    const { height, props } = TORRENT_SLOPE.island!;
    for (const rock of props.filter(({ model, height: tall }) => model === 'r8-r1-gros-bloc' && tall > 0.55)) {
      const base = height(rock.x, rock.z) + rock.lift;
      const { y } = lowestSeat(rock.x, rock.z, rock.height);
      const held = props.some((other) => other !== rock && height(other.x, other.z) + other.lift < base && height(other.x, other.z) + other.lift + other.height > base && Math.hypot(other.x - rock.x, other.z - rock.z) < 0.6 * rock.height);
      expect(held || base <= y + 0.05, `${rock.x} ${rock.z}`).toBe(true);
    }
  });

  it('piles thick snow with a sharp edge near the camera', () => {
    const { height, matter } = TORRENT_SLOPE.island!;
    expect(matter!(2.6, -3.4, 0).snow).toBe(1);
    const steps = Array.from({ length: 60 }, (_, index) => height(2.6, -3.4 + index * 0.05) - height(2.6, -3.35 + index * 0.05));
    expect(Math.max(...steps)).toBeGreaterThan(0.04);
  });

  it('throws spray at the foot of the falls, on the water', () => {
    for (const { x, y } of TORRENT_SLOPE.scenery!.sprays!) {
      expect(Math.abs(y - torrentLevel(x))).toBeLessThan(0.3);
      const fall = FALLS.find(({ lip }) => lip > x)!;
      expect(torrentLevel(fall.lip) - torrentLevel(x)).toBeGreaterThan(1.5);
    }
  });
});
