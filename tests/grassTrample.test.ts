import { describe, expect, it } from 'vitest';
import valleyGrassGraph from '../public/shader-graphs/ValleyGrassPBR.json';
import {
  GRASS_TRAMPLE_RADIUS,
  grassTrampleOffset,
} from '../src/mocup/blockout/grassTrample';

describe('grass trample', () => {
  it('bends a blade away from a nearby foot and leaves a distant blade still', () => {
    const near = grassTrampleOffset(0.1, 0, 0.4, [[0, 0, 0, 1]]);
    const far = grassTrampleOffset(3, 0, 0.4, [[0, 0, 0, 1]]);
    const idle = grassTrampleOffset(0.1, 0, 0.4, [[0, 0, 0, 0]]);

    expect(GRASS_TRAMPLE_RADIUS).toBeGreaterThan(0.4);
    expect(near.x).toBeGreaterThan(0.02);
    expect(Math.abs(near.z)).toBeLessThan(1e-5);
    expect(far.x).toBeCloseTo(0, 5);
    expect(far.z).toBeCloseTo(0, 5);
    expect(idle.x).toBeCloseTo(0, 5);
  });

  it('bends the tip more than the root', () => {
    const tip = grassTrampleOffset(0.12, 0, 0.45, [[0, 0, 0, 1]]);
    const root = grassTrampleOffset(0.12, 0, 0.02, [[0, 0, 0, 1]]);

    expect(tip.x).toBeGreaterThan(root.x);
  });

  it('presses a nearby blade down and leaves a distant blade upright', () => {
    const near = grassTrampleOffset(0.1, 0, 0.45, [[0, 0, 0, 1]]);
    const far = grassTrampleOffset(3, 0, 0.45, [[0, 0, 0, 1]]);
    const idle = grassTrampleOffset(0.1, 0, 0.45, [[0, 0, 0, 0]]);

    expect(near.y).toBeLessThan(-0.04);
    expect(far.y).toBeCloseTo(0, 5);
    expect(idle.y).toBeCloseTo(0, 5);
  });

  it('feeds six trampler slots and a trample function into the grass graph', () => {
    const graph = valleyGrassGraph as {
      properties: Record<string, { type: string }>;
      nodes: Array<{ id?: string; type: string; data?: { functionName?: string; propertyName?: string } }>;
    };

    expect(graph.properties.trampler0?.type).toBe('vec4f');
    expect(graph.properties.trampler5?.type).toBe('vec4f');
    expect(
      graph.nodes.some(
        (node) => node.type === 'CustomFunction' && node.data?.functionName === 'valley_grass_trample'
      )
    ).toBe(true);
    expect(graph.nodes.some((node) => node.id === 'add_trample_y')).toBe(true);
  });
});
