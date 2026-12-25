import { describe, expect, it } from 'vitest';
import {
  GRASS_DRAW_DISTANCE_MAX,
  collectGrassInstances,
  grassChunkId,
  grassChunkUsesFarLayer,
  grassCullDistance,
  partitionGrassChunks,
  thinGrassInstances,
} from '../src/mocup/blockout/grassField';
import { createGrassTuftMesh } from '../src/mocup/blockout/grassMesh';
import { grassReliefHeight } from '../src/mocup/blockout/grassRelief';
import { sampleValleyGroundLook } from '../src/mocup/blockout/valleyGroundLook';
import { bakeValley } from '../src/mocup/blockout/valleyHeight';

describe('valley grass field', () => {
  it('builds one shared tuft instead of a valley-sized mesh', () => {
    const tuft = createGrassTuftMesh();
    expect(tuft.vertices.length / 20).toBe(16);
    expect(tuft.indices.length).toBe(24);
  });

  it('keeps a dense instance field on the meadow', () => {
    const instances = collectGrassInstances(bakeValley());
    expect(instances.length).toBeGreaterThan(50_000);
  });

  it('skips instances on village earth, paths and the river', () => {
    const instances = collectGrassInstances(bakeValley());
    const near = (x: number, z: number) =>
      instances.some((instance) => Math.hypot(instance.x - x, instance.z - z) < 0.2);

    expect(near(0, 0)).toBe(false);
    expect(near(-9, 0)).toBe(false);
    expect(near(-2.6, -1.5)).toBe(false);
  });

  it('never plants a tuft on dirt-colored ground', () => {
    const instances = collectGrassInstances(bakeValley());
    const onDirt = instances.filter((instance) => {
      const color = sampleValleyGroundLook(instance.x, instance.z);
      return color[0] >= color[1];
    });

    expect(onDirt).toEqual([]);
  });

  it('keeps the village clearing free of grass blades', () => {
    const instances = collectGrassInstances(bakeValley());
    const inClearing = instances.filter(
      (instance) => Math.hypot(instance.x, instance.z) < 5.4
    );

    expect(inClearing.length).toBe(0);
  });

  it('paints each tuft with the ground color under it', () => {
    const instances = collectGrassInstances(bakeValley()).filter(
      (instance) => instance.x > 12 && instance.x < 24 && instance.z > 12 && instance.z < 24
    );
    expect(instances.length).toBeGreaterThan(8);

    for (const instance of instances) {
      expect(instance.color).toEqual(sampleValleyGroundLook(instance.x, instance.z));
    }
  });

  it('gives darker meadow instances a taller scale', () => {
    const instances = collectGrassInstances(bakeValley()).filter(
      (instance) => instance.x > 12 && instance.x < 24 && instance.z > 12 && instance.z < 24
    );
    expect(instances.length).toBeGreaterThan(8);

    const darkest = instances.reduce((best, instance) =>
      sampleValleyGroundLook(instance.x, instance.z)[1] <
      sampleValleyGroundLook(best.x, best.z)[1]
        ? instance
        : best
    );
    const lightest = instances.reduce((best, instance) =>
      sampleValleyGroundLook(instance.x, instance.z)[1] >
      sampleValleyGroundLook(best.x, best.z)[1]
        ? instance
        : best
    );

    expect(sampleValleyGroundLook(darkest.x, darkest.z)[1]).toBeLessThan(
      sampleValleyGroundLook(lightest.x, lightest.z)[1] - 0.03
    );
    expect(darkest.height).toBeGreaterThan(lightest.height);
    expect(darkest.height).toBe(grassReliefHeight(darkest.x, darkest.z));
    expect(lightest.height).toBe(grassReliefHeight(lightest.x, lightest.z));
  });

  it('puts each instance only in its own valley chunk', () => {
    const instances = collectGrassInstances(bakeValley());
    const chunks = partitionGrassChunks(instances);
    expect(chunks.length).toBeGreaterThan(4);

    for (const chunk of chunks) {
      for (const instance of chunk.instances) {
        expect(grassChunkId(instance.x, instance.z)).toEqual({ ix: chunk.ix, iz: chunk.iz });
      }
    }
  });

  it('uses the far grass layer only when the camera is close and the chunk is distant', () => {
    expect(grassChunkUsesFarLayer(8, 30)).toBe(true);
    expect(grassChunkUsesFarLayer(8, 12)).toBe(false);
    expect(grassChunkUsesFarLayer(24, 30)).toBe(false);
    expect(grassChunkUsesFarLayer(42, 50)).toBe(false);
  });

  it('keeps the full meadow at density 1, about half at 0.5, and none at 0', () => {
    const instances = collectGrassInstances(bakeValley());
    const full = thinGrassInstances(instances, 1);
    const half = thinGrassInstances(instances, 0.5);
    const empty = thinGrassInstances(instances, 0);

    expect(full).toHaveLength(instances.length);
    expect(half.length).toBeGreaterThan(instances.length * 0.4);
    expect(half.length).toBeLessThan(instances.length * 0.6);
    expect(thinGrassInstances(instances, 0.5)).toEqual(half);
    expect(empty).toEqual([]);
  });

  it('keeps village earth, paths and the river free of grass after thinning', () => {
    const thinned = thinGrassInstances(collectGrassInstances(bakeValley()), 0.5);
    const near = (x: number, z: number) =>
      thinned.some((instance) => Math.hypot(instance.x - x, instance.z - z) < 0.2);

    expect(near(0, 0)).toBe(false);
    expect(near(-9, 0)).toBe(false);
    expect(near(-2.6, -1.5)).toBe(false);
  });

  it('leaves draw distance open at the maximum and cuts distant chunks when shortened', () => {
    expect(grassCullDistance(GRASS_DRAW_DISTANCE_MAX)).toBe(Number.POSITIVE_INFINITY);
    expect(grassCullDistance(18)).toBe(18);
    expect(grassCullDistance(18)).toBeLessThan(40);
  });
});
