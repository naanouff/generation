import { describe, expect, it } from 'vitest';
import type { AnimalKind } from '../src/game/model/animals';
import { animalBodyState, startMotion, type AnimalBodyState } from '../src/mocup/blockout/animalMotion';
import valleyGrassGraph from '../public/shader-graphs/ValleyGrassPBR.json';
import {
  GRASS_TRAMPLE_RADIUS,
  GRASS_TRAMPLER_COUNT,
  grassTrampleOffset,
  grassTramplers,
} from '../src/mocup/blockout/grassTrample';

describe('grass trample', () => {
  it('bends a blade away from a nearby foot and leaves a distant blade still', () => {
    const near = grassTrampleOffset(0.1, 0, 0.4, [[0, GRASS_TRAMPLE_RADIUS, 0, 1]]);
    const far = grassTrampleOffset(3, 0, 0.4, [[0, GRASS_TRAMPLE_RADIUS, 0, 1]]);
    const idle = grassTrampleOffset(0.1, 0, 0.4, [[0, GRASS_TRAMPLE_RADIUS, 0, 0]]);

    expect(GRASS_TRAMPLE_RADIUS).toBeGreaterThan(0.4);
    expect(near.x).toBeGreaterThan(0.02);
    expect(Math.abs(near.z)).toBeLessThan(1e-5);
    expect(far.x).toBeCloseTo(0, 5);
    expect(far.z).toBeCloseTo(0, 5);
    expect(idle.x).toBeCloseTo(0, 5);
  });

  it('bends the tip more than the root', () => {
    const tip = grassTrampleOffset(0.12, 0, 0.45, [[0, GRASS_TRAMPLE_RADIUS, 0, 1]]);
    const root = grassTrampleOffset(0.12, 0, 0.02, [[0, GRASS_TRAMPLE_RADIUS, 0, 1]]);

    expect(tip.x).toBeGreaterThan(root.x);
  });

  it('presses a nearby blade down and leaves a distant blade upright', () => {
    const near = grassTrampleOffset(0.1, 0, 0.45, [[0, GRASS_TRAMPLE_RADIUS, 0, 1]]);
    const far = grassTrampleOffset(3, 0, 0.45, [[0, GRASS_TRAMPLE_RADIUS, 0, 1]]);
    const idle = grassTrampleOffset(0.1, 0, 0.45, [[0, GRASS_TRAMPLE_RADIUS, 0, 0]]);

    expect(near.y).toBeLessThan(-0.04);
    expect(far.y).toBeCloseTo(0, 5);
    expect(idle.y).toBeCloseTo(0, 5);
  });

  it('feeds twelve trampler slots and a trample function into the grass graph', () => {
    const graph = valleyGrassGraph as {
      properties: Record<string, { type: string }>;
      nodes: Array<{ id?: string; type: string; data?: { functionName?: string; propertyName?: string } }>;
    };

    expect(graph.properties.trampler0?.type).toBe('vec4f');
    expect(graph.properties[`trampler${GRASS_TRAMPLER_COUNT - 1}`]?.type).toBe('vec4f');
    expect(
      graph.nodes.some(
        (node) => node.type === 'CustomFunction' && node.data?.functionName === 'valley_grass_trample'
      )
    ).toBe(true);
    expect(graph.nodes.some((node) => node.id === 'add_trample_y')).toBe(true);
  });

  it('lets animals part the grass less than people, each by its size, and never while swimming', () => {
    const at = (kind: AnimalKind, x: number, afloat = false): AnimalBodyState =>
      animalBodyState(kind, kind, 1, { ...startMotion({ x, z: 0, yaw: 0, gait: 'graze' }) }, { x, z: 0 }, { y: 0, afloat });
    const [person, boar, rabbit, none] = grassTramplers(
      [{ x: 0, z: 0 }],
      [at('rabbit', 9), at('duck', 1, true), at('boar', 4)],
      { x: 0, z: 0 }
    );

    expect(person).toEqual([0, GRASS_TRAMPLE_RADIUS, 0, 1]);
    expect([boar![0], rabbit![0]]).toEqual([4, 9]);
    expect(boar![1]).toBeLessThan(person![1]);
    expect(rabbit![1]).toBeLessThan(boar![1]);
    expect(rabbit![3]).toBeLessThan(boar![3]);
    expect(none).toEqual([0, 0, 0, 0]);
  });

  it('keeps the slots for people and the animals nearest to the camera when there are too many', () => {
    const herd = Array.from({ length: 15 }, (_, x) =>
      animalBodyState(`deer:${x}`, 'deer', 1, startMotion({ x, z: 0, yaw: 0, gait: 'graze' }), { x, z: 0 }, { y: 0, afloat: false })
    );
    const slots = grassTramplers([{ x: 50, z: 0 }], herd, { x: 14, z: 0 });

    expect(slots).toHaveLength(GRASS_TRAMPLER_COUNT);
    expect(slots.map(([x]) => x)).toEqual([50, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4]);
  });
});
