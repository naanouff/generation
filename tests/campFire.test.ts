import { describe, expect, it } from 'vitest';
import { compileParticleGraph, validateParticleGraph } from '@naanouff/w3dts-particles';
import particleGraph from '../public/shader-graphs/CampFireParticleGraph.json';
import { CAMP } from '../src/mocup/layout';
import {
  CAMP_FIRE_FLAME_COUNT,
  CAMP_FIRE_SMOKE_COUNT,
  campFireEmitterPoses,
  campFireGraphs,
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
  it('drives a slow cartoon flame and a slow smoke column with stateful graphs', () => {
    const graphs = campFireGraphs();

    expect(graphs.flame.id).toBe('camp-fire-flame');
    expect(graphs.smoke.id).toBe('camp-fire-smoke');
    expect(graphs.flame.nodes.some((node) => node.type === 'EmitPoint')).toBe(true);
    expect(graphs.smoke.nodes.some((node) => node.type === 'EmitPoint')).toBe(true);
    expect(graphs.flame.nodes.some((node) => node.type === 'ColorOverLife')).toBe(false);
    expect(graphs.smoke.nodes.some((node) => node.type === 'ColorOverLife')).toBe(false);
    expect(validateParticleGraph(graphs.flame).ok).toBe(true);
    expect(validateParticleGraph(graphs.smoke).ok).toBe(true);
    expect(compileParticleGraph(graphs.flame).simMode).toBe('stateful');
    expect(compileParticleGraph(graphs.smoke).simMode).toBe('stateful');
    expect(nodeProperty(graphs.flame, 'EmitPoint', 'life')).toBeGreaterThan(1.2);
    expect(nodeProperty(graphs.smoke, 'EmitPoint', 'life')).toBeGreaterThan(4);
    expect(nodeProperty(graphs.flame, 'EmitPoint', 'speed')).toBeLessThan(0.5);
    expect(nodeProperty(graphs.smoke, 'EmitPoint', 'speed')).toBeLessThan(0.2);
    expect(nodeProperty(graphs.flame, 'ForceTurbulence', 'frequency')).toBeLessThan(1);
    expect(nodeProperty(graphs.smoke, 'ForceTurbulence', 'frequency')).toBeLessThan(0.35);
    expect(nodeProperty(graphs.flame, 'SizeOverLife', 'startSize')).toBeGreaterThan(0.16);
    expect(nodeProperty(graphs.smoke, 'SizeOverLife', 'startSize')).toBeGreaterThan(
      nodeProperty(graphs.flame, 'SizeOverLife', 'startSize')
    );
  });

  it('places flame and smoke emitters on the camp fire stones', () => {
    const groundY = 4.2;
    const poses = campFireEmitterPoses(groundY);

    expect(poses.flame.x).toBe(CAMP.fire.x);
    expect(poses.flame.z).toBe(CAMP.fire.z);
    expect(poses.smoke.x).toBe(CAMP.fire.x);
    expect(poses.smoke.z).toBe(CAMP.fire.z);
    expect(poses.flame.y).toBeGreaterThan(groundY);
    expect(poses.smoke.y).toBeGreaterThan(poses.flame.y);
    expect(CAMP_FIRE_FLAME_COUNT).toBeGreaterThan(32);
    expect(CAMP_FIRE_SMOKE_COUNT).toBeGreaterThan(16);
    expect(CAMP_FIRE_FLAME_COUNT).toBeLessThan(160);
    expect(CAMP_FIRE_SMOKE_COUNT).toBeLessThan(80);
  });

  it('draws campfire particles as blended cylindrical billboards after the skybox', () => {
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
});
