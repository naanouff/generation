import { beforeEach, describe, expect, it } from 'vitest';
import type { ShaderGraph } from '@naanouff/w3dts-core';
import valleyPuddleGraph from '../public/shader-graphs/ValleyPuddlePBR.json';
import puddleShader from '../public/shaders/shared/valley_puddle_functions.wgsl?raw';
import { CAMP, RIVER } from '../src/mocup/layout';
import { resetGroundWear, stampGroundWearSegment } from '../src/mocup/blockout/groundWear';
import { grassReliefHeight } from '../src/mocup/blockout/grassRelief';
import { createValleyPuddleMaterialOptions } from '../src/mocup/blockout/materials';
import {
  RAIN_PUDDLE_COUNT,
  collectRainPuddleSites,
  createPuddleQuadMesh,
  puddleLevel,
  rainPuddlesVisible,
} from '../src/mocup/blockout/rainPuddles';
import { valleyGroundHoldsPuddle } from '../src/mocup/blockout/valleyGroundLook';
import { sampleRiverHit } from '../src/mocup/blockout/valleyElevation';
import { weatherLook } from '../src/mocup/weather';

const RUN = { deltaTime: 1 / 60, paused: false, pace: 1 };

describe('rain puddle sites', () => {
  beforeEach(() => {
    resetGroundWear();
  });

  it('places every puddle on bare earth, off grass, water, fire and huts', () => {
    const sites = collectRainPuddleSites();

    expect(sites.length).toBe(RAIN_PUDDLE_COUNT);
    expect(sites.length).toBeGreaterThanOrEqual(8);
    expect(sites.length).toBeLessThanOrEqual(14);

    for (const site of sites) {
      expect(valleyGroundHoldsPuddle(site.x, site.z)).toBe(true);
      expect(grassReliefHeight(site.x, site.z)).toBe(0);
      expect(sampleRiverHit(site.x, site.z).dist).toBeGreaterThan(RIVER.waterHalfWidth + 0.3);
      expect(Math.hypot(site.x - CAMP.fire.x, site.z - CAMP.fire.z)).toBeGreaterThan(1.4);
      for (const shelter of CAMP.shelters) {
        expect(Math.hypot(site.x - shelter.x, site.z - shelter.z)).toBeGreaterThan(1.6);
      }
    }
  });

  it('keeps meadow grass free of puddle sites', () => {
    expect(valleyGroundHoldsPuddle(18, 18)).toBe(false);
    expect(collectRainPuddleSites().some((site) => Math.hypot(site.x - 18, site.z - 18) < 4)).toBe(
      false
    );
  });

  it('covers village earth and a river bank without seeding frozen paths', () => {
    const sites = collectRainPuddleSites();
    const village = sites.filter((site) => Math.hypot(site.x, site.z) < 6.5);
    const bank = sites.filter(
      (site) => sampleRiverHit(site.x, site.z).dist < RIVER.bankHalfWidth
    );

    expect(village.length).toBeGreaterThan(0);
    expect(bank.length).toBeGreaterThan(0);
  });

  it('lets a worn meadow passage hold a puddle on bare earth', () => {
    expect(valleyGroundHoldsPuddle(12, 8)).toBe(false);
    for (let pass = 0; pass < 14; pass += 1) {
      stampGroundWearSegment(10, 8, 14, 8, RUN);
    }
    expect(valleyGroundHoldsPuddle(12, 8)).toBe(true);
  });

  it('keeps the puddle scatter stable across calls', () => {
    expect(collectRainPuddleSites()).toEqual(collectRainPuddleSites());
  });

  it('shows puddles only while rain is falling', () => {
    expect(rainPuddlesVisible(weatherLook('rain').precip)).toBe(true);
    expect(rainPuddlesVisible(weatherLook('clear').precip)).toBe(false);
    expect(rainPuddlesVisible(weatherLook('fog').precip)).toBe(false);
    expect(rainPuddlesVisible(weatherLook('snow').precip)).toBe(false);
  });

  it('shades puddles as dark PBR water so roughness can reflect the sky', () => {
    const graph = valleyPuddleGraph as unknown as ShaderGraph & {
      properties: { roughness?: { defaultValue?: number } };
      nodes: Array<{ type: string }>;
    };
    const options = createValleyPuddleMaterialOptions(graph);

    expect(graph.nodes.some((node) => node.type === 'PBRMasterNode')).toBe(true);
    expect(graph.properties.roughness?.defaultValue).toBeLessThan(0.12);
    expect(options.shadingModel).toBe('pbr');
    expect(options.roughness).toBeLessThan(0.12);
    expect(options.alphaMode).toBe('BLEND');
    expect(options.properties?.tag).toBe('transparent');
    expect(options.properties?.ior).toBe(1.33);
    expect(luma(options.properties?.baseColor)).toBeLessThan(0.45);
    expect(puddleShader).toContain('valley_puddle_opacity');
    expect(puddleShader).not.toContain('0.86, 0.89, 0.92');
  });

  it('fills under the rain and dries afterwards instead of popping', () => {
    const wet = puddleLevel(0, 'rain', 1);
    expect(wet).toBeGreaterThan(0);
    expect(wet).toBeLessThan(0.2);
    expect(puddleLevel(wet, 'rain', 600)).toBe(1);
    expect(puddleLevel(1, 'none', 1)).toBeLessThan(1);
    expect(puddleLevel(1, 'none', 600)).toBe(0);
    expect(puddleLevel(1, 'snow', 0.01)).toBe(0);
  });

  it('mixes small puddles with a few wide ones', () => {
    const radii = collectRainPuddleSites().map((site) => site.radius);
    expect(Math.max(...radii)).toBeGreaterThan(Math.min(...radii) * 1.6);
  });

  it('opens rings where raindrops fall', () => {
    expect(puddleShader).toContain('valley_puddle_drops');
    const time = valleyPuddleGraph.connections.find((edge) => edge.toNodeId === 'puddle_normal' && edge.toSocketId === 'time');
    expect(time).toBeDefined();
  });

  it('gives each puddle its own shape seed', () => {
    const sites = collectRainPuddleSites();
    const seeds = sites.map((site) => site.seed);

    expect(seeds.every((seed) => seed >= 0 && seed < 1)).toBe(true);
    expect(new Set(seeds).size).toBe(seeds.length);
    expect(collectRainPuddleSites().map((site) => site.seed)).toEqual(seeds);
  });

  it('stores the puddle seed on the mesh so one material can vary the silhouette', () => {
    const mesh = createPuddleQuadMesh(0.37);

    expect(mesh.vertices[16]).toBeCloseTo(0.37);
    expect(mesh.vertices[36]).toBeCloseTo(0.37);
  });

  it('varies the puddle silhouette from a seed and raises a normal-map rim', () => {
    const graph = valleyPuddleGraph as unknown as ShaderGraph & {
      nodes: Array<{
        type: string;
        data?: { functionName?: string };
        inputs?: Array<{ id: string }>;
      }>;
    };

    expect(puddleShader).toContain('seed: f32');
    expect(puddleShader).toContain('valley_puddle_height');
    expect(puddleShader).toContain('valley_puddle_rim');
    expect(graph.nodes.some((node) => node.type === 'VertexColor')).toBe(true);
    for (const name of ['valley_puddle_look', 'valley_puddle_opacity', 'valley_puddle_normal']) {
      const node = graph.nodes.find((item) => item.data?.functionName === name);
      expect(node?.inputs?.some((input) => input.id === 'seed')).toBe(true);
    }
  });
});

function luma(color: unknown): number {
  if (!Array.isArray(color) || color.length < 3) return 1;
  const r = typeof color[0] === 'number' ? color[0] : 1;
  const g = typeof color[1] === 'number' ? color[1] : 1;
  const b = typeof color[2] === 'number' ? color[2] : 1;
  return (r + g + b) / 3;
}
