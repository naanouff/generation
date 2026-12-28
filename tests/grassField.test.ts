import { beforeEach, describe, expect, it } from 'vitest';
import {
  GRASS_DRAW_DISTANCE_MAX,
  collectGrassInstances,
  grassChunkId,
  liveGrassInstances,
  grassChunkUsesFarLayer,
  grassCullDistance,
  partitionGrassChunks,
  thinGrassInstances,
} from '../src/mocup/blockout/grassField';
import { createGrassTuftMesh } from '../src/mocup/blockout/grassMesh';
import {
  resetGroundWear,
  sampleGroundWear,
  stampGroundWearSegment,
  stepGroundWear,
  takeDirtyGrassChunks,
} from '../src/mocup/blockout/groundWear';
import { grassReliefHeight } from '../src/mocup/blockout/grassRelief';
import { sampleValleyGroundLook } from '../src/mocup/blockout/valleyGroundLook';
import { bakeValley } from '../src/mocup/blockout/valleyHeight';

const RUN = { deltaTime: 1 / 60, paused: false, pace: 1 };

describe('valley grass field', () => {
  let field: ReturnType<typeof bakeValley> | undefined;
  let unstamped: ReturnType<typeof collectGrassInstances> | undefined;

  beforeEach(() => {
    resetGroundWear();
  });

  const baked = () => {
    field ??= bakeValley();
    return field;
  };

  const unstampedGrass = () => {
    unstamped ??= collectGrassInstances(baked());
    return unstamped;
  };

  it('builds one shared tuft instead of a valley-sized mesh', () => {
    const tuft = createGrassTuftMesh();
    expect(tuft.vertices.length / 20).toBe(16);
    expect(tuft.indices.length).toBe(24);
  });

  it('keeps a dense instance field on the meadow', () => {
    const instances = unstampedGrass();
    expect(instances.length).toBeGreaterThan(50_000);
  });

  it('skips instances on village earth, worn passages and the river', () => {
    for (let pass = 0; pass < 14; pass += 1) {
      stampGroundWearSegment(10, 8, 14, 8, RUN);
    }
    const instances = collectGrassInstances(baked());
    const near = (x: number, z: number) =>
      instances.some((instance) => Math.hypot(instance.x - x, instance.z - z) < 0.2);

    expect(near(0, 0)).toBe(false);
    expect(near(-9, 0)).toBe(false);
    expect(near(12, 8)).toBe(false);
  });

  it('never plants a tuft on dirt-colored ground', () => {
    const instances = unstampedGrass();
    const onDirt = instances.filter((instance) => {
      const color = sampleValleyGroundLook(instance.x, instance.z);
      return color[0] >= color[1];
    });

    expect(onDirt).toEqual([]);
  });

  it('keeps the village clearing free of grass blades', () => {
    const instances = unstampedGrass();
    const inClearing = instances.filter(
      (instance) => Math.hypot(instance.x, instance.z) < 5.4
    );

    expect(inClearing.length).toBe(0);
  });

  it('paints each tuft with the ground color under it', () => {
    const instances = unstampedGrass().filter(
      (instance) => instance.x > 12 && instance.x < 24 && instance.z > 12 && instance.z < 24
    );
    expect(instances.length).toBeGreaterThan(8);

    for (const instance of instances) {
      expect(instance.color).toEqual(sampleValleyGroundLook(instance.x, instance.z));
    }
  });

  it('gives darker meadow instances a taller scale', () => {
    const instances = unstampedGrass().filter(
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
    const instances = unstampedGrass();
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
    const instances = unstampedGrass();
    const full = thinGrassInstances(instances, 1);
    const half = thinGrassInstances(instances, 0.5);
    const empty = thinGrassInstances(instances, 0);

    expect(full).toHaveLength(instances.length);
    expect(half.length).toBeGreaterThan(instances.length * 0.4);
    expect(half.length).toBeLessThan(instances.length * 0.6);
    expect(thinGrassInstances(instances, 0.5)).toEqual(half);
    expect(empty).toEqual([]);
  });

  it('keeps village earth, worn passages and the river free of grass after thinning', () => {
    for (let pass = 0; pass < 14; pass += 1) {
      stampGroundWearSegment(10, 8, 14, 8, RUN);
    }
    const thinned = thinGrassInstances(collectGrassInstances(baked()), 0.5);
    const near = (x: number, z: number) =>
      thinned.some((instance) => Math.hypot(instance.x - x, instance.z - z) < 0.2);

    expect(near(0, 0)).toBe(false);
    expect(near(-9, 0)).toBe(false);
    expect(near(12, 8)).toBe(false);
  });

  it('leaves draw distance open at the maximum and cuts distant chunks when shortened', () => {
    expect(grassCullDistance(GRASS_DRAW_DISTANCE_MAX)).toBe(Number.POSITIVE_INFINITY);
    expect(grassCullDistance(18)).toBe(18);
    expect(grassCullDistance(18)).toBeLessThan(40);
  });

  it('rewrites a grass chunk only when wear crosses the grass threshold', () => {
    takeDirtyGrassChunks();
    stampGroundWearSegment(12, 8, 12.04, 8, RUN);

    if (sampleGroundWear(12, 8) <= 0.12) {
      expect(takeDirtyGrassChunks()).toEqual([]);
    }

    for (let pass = 0; pass < 14; pass += 1) {
      stampGroundWearSegment(10, 8, 14, 8, RUN);
    }
    const wornChunk = grassChunkId(12, 8);
    expect(takeDirtyGrassChunks()).toContainEqual(wornChunk);
    expect(
      collectGrassInstances(baked()).some(
        (instance) => Math.hypot(instance.x - 12, instance.z - 8) < 0.2
      )
    ).toBe(false);
  });

  it('lets grass return on a worn passage after unused wear recedes', () => {
    for (let pass = 0; pass < 14; pass += 1) {
      stampGroundWearSegment(10, 8, 14, 8, RUN);
    }
    takeDirtyGrassChunks();

    for (let second = 0; second < 1400; second += 1) {
      stepGroundWear({ deltaTime: 1, paused: false, pace: 1 });
    }

    expect(sampleGroundWear(12, 8)).toBeLessThan(0.12);
    expect(takeDirtyGrassChunks()).toContainEqual(grassChunkId(12, 8));
    expect(grassReliefHeight(12, 8)).toBeGreaterThan(0);
    expect(
      collectGrassInstances(baked()).some(
        (instance) => Math.hypot(instance.x - 12, instance.z - 8) < 0.35
      )
    ).toBe(true);
  });

  it('filters cached grass tufts by wear without rebuilding their placements', () => {
    const source = unstampedGrass();
    const before = source.filter((instance) => Math.hypot(instance.x - 12, instance.z - 8) < 0.35);
    expect(before.length).toBeGreaterThan(0);

    for (let pass = 0; pass < 14; pass += 1) {
      stampGroundWearSegment(10, 8, 14, 8, RUN);
    }

    const live = liveGrassInstances(source);
    expect(live.length).toBeLessThan(source.length);
    expect(live.some((instance) => Math.hypot(instance.x - 12, instance.z - 8) < 0.35)).toBe(false);
    expect(live[0]).toBe(source.find((instance) => live.includes(instance)));
  });
});
