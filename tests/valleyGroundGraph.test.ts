import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ShaderGraph } from '@naanouff/w3dts-core';
import valleyGrassGraph from '../public/shader-graphs/ValleyGrassPBR.json';
import valleyGroundGraph from '../public/shader-graphs/ValleyGroundPBR.json';
import {
  createValleyGrassMaterialOptions,
  createValleyGroundMaterialOptions,
} from '../src/mocup/blockout/materials';

describe('valley ground shader graph', () => {
  it('evaluates ground masks from world position so edges are not tied to the mesh grid', () => {
    const graph = valleyGroundGraph as unknown as ShaderGraph & {
      nodes: Array<{ type: string; data?: { functionName?: string } }>;
    };

    expect(graph.id).toBe('ValleyGroundPBR');
    expect(graph.nodes.some((node) => node.type === 'GetWorldPosition')).toBe(true);
    expect(
      graph.nodes.some(
        (node) => node.type === 'CustomFunction' && node.data?.functionName === 'valley_ground_look'
      )
    ).toBe(true);
  });

  it('perturbs the ground normal from the same tache masks so patch edges catch light', () => {
    const graph = valleyGroundGraph as unknown as ShaderGraph & {
      nodes: Array<{ id: string; type: string; data?: { functionName?: string } }>;
      connections: Array<{ fromNodeId: string; toNodeId: string; toSocketId: string }>;
    };
    const normalNode = graph.nodes.find(
      (node) => node.type === 'CustomFunction' && node.data?.functionName === 'valley_ground_normal'
    );

    expect(graph.nodes.some((node) => node.type === 'GetWorldNormal')).toBe(true);
    expect(normalNode).toBeDefined();
    expect(
      graph.connections.some(
        (connection) =>
          connection.fromNodeId === normalNode?.id &&
          connection.toNodeId === 'master' &&
          connection.toSocketId === 'normal'
      )
    ).toBe(true);
  });

  it('binds the valley ground graph so the clearing, banks and paths shade per pixel', () => {
    const graph = { id: 'ValleyGroundPBR', nodes: [], connections: [] } as unknown as ShaderGraph;
    const options = createValleyGroundMaterialOptions(graph);

    expect(options.shaderGraph).toBe(graph);
    expect(options.shadingModel).toBe('pbr');
    expect(options.properties?.baseColor).toEqual([1, 1, 1, 1]);
  });

  it('shades grass blades with the same ground graph so tuft color follows the painted meadow', () => {
    const graph = { id: 'ValleyGrassPBR', nodes: [], connections: [] } as unknown as ShaderGraph;
    const options = createValleyGrassMaterialOptions(graph);

    expect(options.shaderGraph).toBe(graph);
    expect(options.doubleSided).toBe(true);
    expect(options.properties?.baseColor).toEqual([1, 1, 1, 1]);
    expect(options.properties?.emissiveColor).toEqual([0, 0, 0, 1]);
  });

  it('bends grass blades with a traveling wind wave while keeping the painted ground color', () => {
    const graph = valleyGrassGraph as unknown as ShaderGraph & {
      nodes: Array<{ type: string; stage?: string; data?: { functionName?: string } }>;
    };

    expect(graph.id).toBe('ValleyGrassPBR');
    expect(graph.nodes.some((node) => node.type === 'VertexMasterNode')).toBe(true);
    expect(graph.nodes.some((node) => node.type === 'Time')).toBe(true);
    expect(graph.nodes.some((node) => node.type === 'GetInstancePosition')).toBe(true);
    expect(graph.nodes.some((node) => node.type === 'Sin')).toBe(true);
    expect(
      graph.nodes.some(
        (node) => node.type === 'CustomFunction' && node.data?.functionName === 'valley_ground_look'
      )
    ).toBe(true);
  });

  it('samples pathMaskTexture on the ground and grass graphs so live wear can paint dirt', () => {
    for (const graph of [valleyGroundGraph, valleyGrassGraph] as unknown as Array<{
      properties: Record<string, { type?: string }>;
      nodes: Array<{
        type: string;
        data?: { propertyName?: string; functionName?: string };
        inputs?: Array<{ id: string }>;
      }>;
    }>) {
      expect(graph.properties.pathMaskTexture?.type).toBe('texture_2d');
      expect(
        graph.nodes.some(
          (node) => node.type === 'Property' && node.data?.propertyName === 'pathMaskTexture'
        )
      ).toBe(true);
      expect(graph.nodes.some((node) => node.type === 'TextureSample')).toBe(true);
      for (const name of ['valley_ground_look', 'valley_ground_normal']) {
        const node = graph.nodes.find((item) => item.data?.functionName === name);
        expect(node?.inputs?.some((input) => input.id === 'wear')).toBe(true);
      }
    }
  });

  it('reads the ground noise from the baked fields instead of computing it per pixel', () => {
    for (const graph of [valleyGroundGraph, valleyGrassGraph] as unknown as Array<{
      nodes: Array<{ id: string; data?: { propertyName?: string; functionName?: string } }>;
      connections: Array<{ fromNodeId: string; toNodeId: string; toSocketId: string }>;
    }>) {
      for (const name of ['valley_ground_look', 'valley_ground_normal']) {
        const reader = graph.nodes.find((node) => node.data?.functionName === name);
        const read = graph.connections
          .filter((link) => link.toNodeId === reader?.id && link.toSocketId.endsWith('_fields'))
          .map((link) => graph.nodes.find((node) => node.id === link.fromNodeId)?.data?.propertyName);
        expect(read).toEqual(['baseColorTexture', 'emissiveTexture']);
      }
    }
    const perPixel = readFileSync('public/shaders/shared/valley_ground_functions.wgsl', 'utf8');
    expect(perPixel).not.toMatch(/valley_(fbm|noise|hash)\(|valley_ground_noise/);
  });
});
