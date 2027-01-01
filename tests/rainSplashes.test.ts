import { Mesh } from '@naanouff/w3dts-core';
import { describe, expect, it } from 'vitest';
import splashShader from '../public/shaders/shared/weather_fall_functions.wgsl?raw';
import { MAX_RAIN_SPLASHES, collectRainSplashes, groundSplashes, meshTops } from '../src/mocup/blockout/rainSplashes';
import { sampleRiverHit, sampleRiverWaterHeight } from '../src/mocup/blockout/valleyElevation';
import { bakeValley, sampleValleyHeight } from '../src/mocup/blockout/valleyHeight';

const field = bakeValley();

/** Une table d’un mètre de haut : un plateau vers le ciel, un dessous vers le sol, un côté vertical. */
function table(): Mesh {
  const corners = [
    [-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1],
    [-1, 0.9, -1], [1, 0.9, -1], [1, 0.9, 1], [-1, 0.9, 1],
  ];
  const vertices = new Float32Array(corners.length * 20);
  corners.forEach((corner, index) => vertices.set(corner, index * 20));
  return new Mesh(vertices, new Uint32Array([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 3, 6, 2, 3, 7, 6]), 'table');
}

describe('rain splashes', () => {
  it('hit the top of an object, never its sides nor its underside', () => {
    const tops = meshTops(table());
    expect(tops.length).toBeGreaterThan(50);
    for (const [x, y, z] of tops) {
      expect(y).toBeCloseTo(1, 5);
      expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThanOrEqual(1);
    }
  });

  it('land on the ground, and on the water over the river', () => {
    const splashes = collectRainSplashes([], groundSplashes(field));
    expect(splashes.length).toBeGreaterThan(5000);
    expect(splashes.length).toBeLessThanOrEqual(MAX_RAIN_SPLASHES);
    let onWater = 0;
    for (const { x, y, z } of splashes) {
      const ground = sampleValleyHeight(field, x, z);
      expect(y).toBeGreaterThan(ground);
      if (sampleRiverHit(x, z).dist > 1) continue;
      onWater += 1;
      expect(y).toBeGreaterThan(sampleRiverWaterHeight(x, z));
    }
    expect(onWater).toBeGreaterThan(50);
  });

  it('fall on a roof instead of the ground it shelters', () => {
    const ground = sampleValleyHeight(field, 4, 4);
    const pose = { x: 4, y: ground, z: 4, yaw: 0.6, scale: 1.5 };
    const near = collectRainSplashes([{ mesh: table(), poses: [pose], shelters: true }], groundSplashes(field)).filter(
      ({ x, z }) => Math.hypot(x - 4, z - 4) < 1.4
    );
    expect(near.length).toBeGreaterThan(5);
    for (const { y } of near) expect(y).toBeGreaterThan(ground + 1.4);
  });

  it('keep the same ground from one laying to the next, with a hundred roofs or none', () => {
    const ground = groundSplashes(field);
    const mesh = table();
    const roofs = Array.from({ length: 100 }, (_, index) => ({ x: (index % 10) * 4 - 18, y: 5, z: Math.floor(index / 10) * 4 - 18, yaw: 0, scale: 1.5 }));
    const splashes = collectRainSplashes([{ mesh, poses: roofs, shelters: true }], ground);
    const onGround = splashes.filter((splash) => ground.includes(splash));
    const radius = Math.SQRT2 * 1.5 * 0.8;
    const open = ground.filter((spot) => roofs.every(({ x, z }) => Math.hypot(spot.x - x, spot.z - z) >= radius));
    expect(onGround).toEqual(open);
    expect(collectRainSplashes([], ground)).toEqual(ground);
  });

  it('each have their own beat, and thin out with the rain', () => {
    const beats = new Set(collectRainSplashes([], groundSplashes(field)).map(({ color }) => color![0]));
    expect(beats.size).toBeGreaterThan(4000);
    expect(splashShader).toContain('drop.y <= amount');
  });
});
