import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSequence } from '../../src/cinematic/sequence';
import { CINEMATIC_SETS, cinematicSet } from '../../src/cinematic/sets';
import { torrentAxis, torrentLevel, TRAIL_SIDE } from '../../src/cinematic/sets/torrentSlope';
import { islandGroundMesh, streamMesh, VERTEX_STRIDE } from '../../src/cinematic/stage/islandMesh';
import { tiltedBounds } from '../../src/cinematic/stage/propStage';

const FLAT = { size: 4, resolution: 5, height: () => 1, paint: () => [1, 0.5, 0] as const };

describe('scenery', () => {
  it('paints every ground with colours a screen can show', () => {
    for (const { name, island, surround } of Object.values(CINEMATIC_SETS)) {
      const ground = island ?? surround!;
      for (let x = -0.5; x <= 0.5; x += 0.05) {
        for (const share of ground.paint(x * ground.size, x * ground.size * 0.7, 0.3)) {
          expect(share, name).toBeGreaterThanOrEqual(0);
          expect(share, name).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('only lights models that a set really holds', () => {
    for (const { name, scenery, island } of Object.values(CINEMATIC_SETS)) {
      if (!island) continue;
      for (const model of scenery?.glowing ?? []) expect(island.props.map((prop) => prop.model), name).toContain(model);
    }
  });

  it('makes the torrent run down, above its bed and below the trail', () => {
    const { height } = cinematicSet('torrent-slope')!.island!;
    for (let x = -30; x < 40; x += 0.5) {
      expect(torrentLevel(x)).toBeLessThan(torrentLevel(x + 0.5));
      expect(height(x, torrentAxis(x))).toBeLessThan(torrentLevel(x));
    }
    for (const x of [-20, -8, 4, 16]) expect(height(x, torrentAxis(x) + TRAIL_SIDE)).toBeGreaterThan(torrentLevel(x) - 0.6);
  });

  it('buries the foot of every mountain cliff in the snow', () => {
    const { height, props } = cinematicSet('mountain-camp')!.island!;
    // Les rochers de la plateforme, au premier plan, ont le pied hors champ.
    for (const wall of props.filter((prop) => prop.model === 'r8-r3-falaise' && prop.z < 20)) {
      const foot = height(wall.x, wall.z) + wall.lift;
      for (const end of [-0.75, 0, 0.75]) {
        expect(height(wall.x + Math.cos(wall.yaw) * end * wall.height, wall.z - Math.sin(wall.yaw) * end * wall.height)).toBeGreaterThan(foot);
      }
    }
  });

  it('leaves a hole in a ground where the valley already is', () => {
    const whole = islandGroundMesh('test', FLAT, { x: 0, z: 0 });
    const holed = islandGroundMesh('test', FLAT, { x: 0, z: 0 }, (x, z) => Math.max(Math.abs(x), Math.abs(z)) < 1);
    expect(whole.indices.length).toBe(16 * 6);
    expect(holed.indices.length).toBe(12 * 6);
  });

  it('marks the steep parts of a stream', () => {
    const { vertices } = streamMesh('test', [{ x: 0, y: 2, z: 0, halfWidth: 1 }, { x: 1, y: 2, z: 0, halfWidth: 1 }, { x: 2, y: 0, z: 0, halfWidth: 1 }], { x: 10, z: 0 });
    const slope = (point: number): number => vertices[point * 2 * VERTEX_STRIDE + 16]!;
    expect(slope(0)).toBe(0);
    expect(slope(2)).toBe(1);
  });

  it('lays a tilted model on its side', () => {
    const { min, max } = tiltedBounds({ min: [-0.1, 0, -0.2], max: [0.1, 0.8, 0.2] }, Math.PI / 2);
    expect(max[1] - min[1]).toBeCloseTo(0.2);
    expect(max[0] - min[0]).toBeCloseTo(0.8);
  });

  it('keeps the tilt of a prop in the file', () => {
    const parsed = parseSequence(JSON.parse(readFileSync('cinematics/intro.sequence.json', 'utf8')));
    if (!parsed.ok) throw new Error(parsed.error);
    expect(parsed.sequence.sets.combe!.find((prop) => prop.id === 'hache-9')!.tilt).toBeCloseTo(Math.PI / 2, 2);
  });

  it('only clears grass for shots that film the valley', () => {
    const parsed = parseSequence(JSON.parse(readFileSync('cinematics/intro.sequence.json', 'utf8')));
    if (!parsed.ok) throw new Error(parsed.error);
    const filmed = parsed.sequence.shots.filter((shot) => shot.set === 'combe').map((shot) => shot.id);
    for (const { shot } of cinematicSet('combe')!.clearings!) expect(filmed).toContain(shot);
  });
});
