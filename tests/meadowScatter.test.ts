import { beforeEach, describe, expect, it } from 'vitest';
import { collectGrassInstances } from '../src/mocup/blockout/grassField';
import {
  GROUND_WEAR_DISK,
  resetGroundWear,
  stampGroundWearSegment,
} from '../src/mocup/blockout/groundWear';
import { grassCover } from '../src/mocup/blockout/grassRelief';
import {
  MEADOW_SCATTER_KINDS,
  collectMeadowScatter,
  liveMeadowScatter,
  meadowScatterModel,
  packMeadowScatterInstances,
} from '../src/mocup/blockout/meadowScatter';
import { sampleValleyGroundLook } from '../src/mocup/blockout/valleyGroundLook';
import { bakeValley } from '../src/mocup/blockout/valleyHeight';

const RUN = { deltaTime: 1 / 60, paused: false, pace: 1 };

describe('valley meadow scatter', () => {
  beforeEach(() => {
    resetGroundWear();
  });

  it('maps pebbles, bushes, stones and flowers to the r8 scatter models', () => {
    expect(MEADOW_SCATTER_KINDS).toEqual(['pebble', 'bush', 'stone', 'flower']);
    expect(meadowScatterModel('pebble').url).toBe('/models/r8-r2-cailloux.glb');
    expect(meadowScatterModel('bush').url).toBe('/models/r8-v2-buisson.glb');
    expect(meadowScatterModel('stone').url).toBe('/models/r8-l3-rocher-rive.glb');
    expect(meadowScatterModel('flower').url).toBe('/models/r8-v4-fleurs.glb');
  });

  it('scatters far fewer props than grass tufts, and keeps every kind present', () => {
    const field = bakeValley();
    const grass = collectGrassInstances(field);
    const scatter = collectMeadowScatter(field);

    expect(scatter.length).toBeGreaterThan(40);
    expect(scatter.length).toBeLessThan(grass.length / 20);
    for (const kind of MEADOW_SCATTER_KINDS) {
      expect(scatter.some((instance) => instance.kind === kind)).toBe(true);
    }
  });

  it('plants scatter only on meadow grass, never on dirt, worn passages or the river', () => {
    for (let pass = 0; pass < 14; pass += 1) {
      stampGroundWearSegment(10, 8, 14, 8, RUN);
    }
    const scatter = collectMeadowScatter(bakeValley());
    const near = (x: number, z: number) =>
      scatter.some((instance) => Math.hypot(instance.x - x, instance.z - z) < 0.35);

    expect(near(0, 0)).toBe(false);
    expect(near(-9, 0)).toBe(false);
    expect(near(12, 8)).toBe(false);

    for (const instance of scatter) {
      expect(grassCover(instance.x, instance.z)).toBeGreaterThan(0);
      const color = sampleValleyGroundLook(instance.x, instance.z);
      expect(color[1]).toBeGreaterThan(color[0]);
    }
  });

  it('packs each scatter instance as a scaled model matrix on the terrain', () => {
    const packed = packMeadowScatterInstances([
      { x: 4, y: 3.1, z: -2, yaw: 0, scale: 0.8 },
    ]);

    expect(packed).toHaveLength(36);
    expect(packed[12]).toBeCloseTo(4, 5);
    expect(packed[13]).toBeCloseTo(3.1, 5);
    expect(packed[14]).toBeCloseTo(-2, 5);
    expect(packed[0]).toBeCloseTo(0.8, 5);
    expect(packed[5]).toBeCloseTo(0.8, 5);
    expect(packed[10]).toBeCloseTo(0.8, 5);
    expect(packed[35]).toBeCloseTo(1, 5);
  });

  it('filters cached meadow scatter by wear without rescanning the valley', () => {
    const field = bakeValley();
    const placed = collectMeadowScatter(field);
    const target = placed.find((instance) => {
      const radius = Math.hypot(instance.x, instance.z);
      return radius > 10 && radius < GROUND_WEAR_DISK - 2;
    });
    expect(target).toBeDefined();

    for (let pass = 0; pass < 14; pass += 1) {
      stampGroundWearSegment(target!.x - 2, target!.z, target!.x + 2, target!.z, RUN);
    }

    const live = liveMeadowScatter(placed);
    expect(live.length).toBeLessThan(placed.length);
    expect(live.some((instance) => instance === target)).toBe(false);
    expect(live.every((instance) => placed.includes(instance))).toBe(true);
  });
});
