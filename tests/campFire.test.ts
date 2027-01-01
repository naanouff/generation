import { describe, expect, it } from 'vitest';
import { compileParticleGraph, validateParticleGraph } from '@naanouff/w3dts-particles';
import particleGraph from '../public/shader-graphs/CampFireParticleGraph.json';
import { CAMP } from '../src/mocup/layout';
import {
  CAMP_FIRE_SMOKE_COUNT,
  CAMP_FIRE_SPARK_COUNT,
  FIRE_LIFE_NODE,
  campFireEmitterPoses,
  campFireGraphs,
  particleLookGraph,
  createCampFireParticleMaterialOptions,
} from '../src/mocup/blockout/campFire';
import type { ShaderGraph } from '@naanouff/w3dts-core';
import type { ParticleGraph } from '@naanouff/w3dts-particles';

function nodeProperty(graph: ParticleGraph, type: string, name: string): number {
  const node = graph.nodes.find((entry) => entry.type === type);
  const value = node?.properties?.[name];
  return typeof value === 'number' ? value : Number.NaN;
}

function graphUsesVertexAlpha(graph: ShaderGraph): boolean {
  return graph.connections.some(
    (connection) =>
      connection.fromNodeId === 'split' &&
      connection.fromSocketId === 'w' &&
      connection.toSocketId === 'b'
  );
}

describe('campfire particles', () => {
  it('drives sparks and a slow smoke column with stateful graphs', () => {
    const graphs = campFireGraphs();

    expect(graphs.sparks.id).toBe('camp-fire-sparks');
    expect(graphs.smoke.id).toBe('camp-fire-smoke');
    for (const graph of [graphs.sparks, graphs.smoke]) {
      expect(validateParticleGraph(graph).ok).toBe(true);
      expect(compileParticleGraph(graph).simMode).toBe('stateful');
      expect(graph.nodes.some((node) => node.type === 'EmitPoint')).toBe(true);
    }
    expect(nodeProperty(graphs.smoke, 'EmitPoint', 'life')).toBeGreaterThan(4);
    expect(nodeProperty(graphs.smoke, 'EmitPoint', 'speed')).toBeLessThan(0.5);
    expect(nodeProperty(graphs.smoke, 'ForceTurbulence', 'frequency')).toBeLessThan(0.35);
  });

  it('lets smoke puffs swell while sparks shrink as they age', () => {
    const { smoke, sparks } = campFireGraphs();

    expect(nodeProperty(smoke, FIRE_LIFE_NODE, 'endSize')).toBeGreaterThan(
      nodeProperty(smoke, FIRE_LIFE_NODE, 'startSize')
    );
    expect(nodeProperty(sparks, FIRE_LIFE_NODE, 'endSize')).toBeLessThan(
      nodeProperty(sparks, FIRE_LIFE_NODE, 'startSize')
    );
  });

  it('hands each particle age to the shader so it can fade and cool', () => {
    const { wgsl } = compileParticleGraph(campFireGraphs().smoke);

    expect(wgsl).toMatch(/p\.color = vec4<f32>\(life_t, life_seed/);
  });

  it('places flame, sparks and smoke on the fire the player built', () => {
    const groundY = 4.2;
    const poses = campFireEmitterPoses({ x: 5, y: groundY, z: -3 });

    expect(poses.flame.x).toBe(5);
    expect(poses.flame.z).toBe(-3);
    expect(poses.sparks).toMatchObject({ x: 5, z: -3 });
    expect(poses.smoke.x).toBe(5);
    expect(poses.smoke.z).toBe(-3);
    expect(poses.flame.y).toBeGreaterThan(groundY);
    expect(poses.sparks.y).toBeGreaterThan(groundY);
    expect(poses.smoke.y).toBeGreaterThan(poses.sparks.y);
    expect(CAMP_FIRE_SPARK_COUNT).toBeLessThan(64);
    expect(CAMP_FIRE_SMOKE_COUNT).toBeGreaterThan(16);
    expect(CAMP_FIRE_SMOKE_COUNT).toBeLessThan(80);
  });

  it('draws shared particles as blended cylindrical billboards after the skybox', () => {
    const graph = particleGraph as unknown as ShaderGraph;
    const options = createCampFireParticleMaterialOptions(graph);

    expect(graph.id).toBe('CampFireParticleGraph_v1');
    expect(graph.nodes.some((node) => node.type === 'Length')).toBe(true);
    expect(graph.nodes.some((node) => node.type === 'Smoothstep')).toBe(true);
    expect(graph.nodes.some((node) => node.type === 'Floor')).toBe(true);
    expect(graphUsesVertexAlpha(graph)).toBe(true);
    expect(options.shaderGraph).toBe(graph);
    expect(options.shadingModel).toBe('unlit');
    expect(options.alphaMode).toBe('BLEND');
    expect(options.doubleSided).toBe(true);
    expect(options.properties?.cylindricalBillboard).toBe(true);
    expect(options.properties?.tag).toBe('transparent');
  });

  it('shades flame, sparks and smoke with their own look, wired to age and time', () => {
    for (const look of ['camp_flame_look', 'camp_spark_look', 'camp_smoke_look', 'storm_smoke_look'] as const) {
      const graph = particleLookGraph(look);
      const node = graph.nodes.find((entry) => entry.type === 'CustomFunction');

      expect(node?.data).toEqual({ functionName: look });
      const wired = graph.connections
        .filter((connection) => connection.toNodeId === node?.id)
        .map((connection) => connection.toSocketId);
      expect(wired).toEqual(['uv', 'life', 'time']);
      expect(graph.connections.some((connection) => connection.toSocketId === 'alpha')).toBe(true);
    }
  });
});
