import { describe, expect, it } from 'vitest';
import type { ShaderGraph } from '@naanouff/w3dts-core';
import valleyLilyGraph from '../public/shader-graphs/ValleyLilyPBR.json';
import { createLilyMaterialOptions } from '../src/mocup/blockout/materials';
import { collectRiverBendStones } from '../src/mocup/blockout/riverStones';
import {
  collectRiverLilies,
  riverLilyModel,
  sampleRiverLilyBob,
} from '../src/mocup/blockout/riverLilies';
import { sampleRiverHit } from '../src/mocup/blockout/valleyElevation';
import { sampleValleyWaterVertexWave } from '../src/mocup/blockout/valleyWaterLook';
import { bakeValley, sampleRiverWaterHeight, sampleValleyHeight } from '../src/mocup/blockout/valleyHeight';
import { RIVER } from '../src/mocup/layout';

describe('valley river lilies', () => {
  it('floats a few lily pads on the river water', () => {
    expect(riverLilyModel().url).toBe('/models/r8-v6-nenuphar.glb');

    const lilies = collectRiverLilies(bakeValley());
    expect(lilies.length).toBeGreaterThanOrEqual(5);
    expect(lilies.length).toBeLessThanOrEqual(10);
    expect(Math.max(...lilies.map((lily) => lily.yaw)) - Math.min(...lilies.map((lily) => lily.yaw))).toBeGreaterThan(0.8);
  });

  it('keeps every lily pad on the water, above the bed and clear of the bend stones', () => {
    const field = bakeValley();
    const lilies = collectRiverLilies(field);
    const stones = collectRiverBendStones(field);

    for (const lily of lilies) {
      const hit = sampleRiverHit(lily.x, lily.z);
      const water = sampleRiverWaterHeight(lily.x, lily.z);
      const bed = sampleValleyHeight(field, lily.x, lily.z);

      expect(hit.dist).toBeLessThan(RIVER.waterHalfWidth - 0.25);
      expect(lily.y).toBeGreaterThan(water - 0.02);
      expect(lily.y).toBeLessThan(water + 0.06);
      expect(lily.y).toBeGreaterThan(bed + 0.08);
      for (const stone of stones) {
        expect(Math.hypot(lily.x - stone.x, lily.z - stone.z)).toBeGreaterThan(1.1);
      }
    }
  });

  it('bobs lily pads with the river waves, not with the meadow wind', () => {
    const graph = valleyLilyGraph as unknown as ShaderGraph & {
      nodes: Array<{ type: string; data?: { propertyName?: string } }>;
      connections: Array<{ toNodeId: string; toSocketId: string }>;
      properties: Record<string, unknown>;
    };
    const texture = { label: 'lily' } as unknown as GPUTexture;
    const options = createLilyMaterialOptions('Lily', texture, true, graph);

    expect(graph.id).toBe('ValleyLilyPBR');
    expect(graph.nodes.some((node) => node.type === 'VertexMasterNode')).toBe(true);
    expect(graph.nodes.some((node) => node.type === 'Time')).toBe(true);
    expect(graph.nodes.some((node) => node.type === 'GetInstancePosition')).toBe(true);
    expect(graph.nodes.filter((node) => node.type === 'Sin').length).toBeGreaterThanOrEqual(4);
    expect(graph.nodes.some((node) => node.type === 'TextureSample')).toBe(true);
    expect(
      graph.nodes.some((node) => node.type === 'Property' && node.data?.propertyName === 'windStrength')
    ).toBe(false);
    expect(graph.properties.windStrength).toBeUndefined();
    expect(graph.connections.some((edge) => edge.toNodeId === 'v_master' && edge.toSocketId === 'position')).toBe(
      true
    );
    expect(options.shaderGraph).toBe(graph);
    expect(options.properties?.baseColorTexture).toBe(texture);
    expect(options.properties?.windStrength).toBeUndefined();

    const lily = collectRiverLilies(bakeValley())[0];
    expect(lily).toBeDefined();
    const early = sampleRiverLilyBob(lily!.x, lily!.z, 0.4);
    const later = sampleRiverLilyBob(lily!.x, lily!.z, 1.7);
    const other = sampleRiverLilyBob(lily!.x + 1.4, lily!.z - 2.1, 0.4);

    expect(early).toBeCloseTo(sampleValleyWaterVertexWave(lily!.x, lily!.z, 0.4), 6);
    expect(later).not.toBeCloseTo(early, 4);
    expect(other).not.toBeCloseTo(early, 4);
    expect(Math.abs(early)).toBeLessThanOrEqual(0.036);
  });
});
