import { beforeEach, describe, expect, it } from 'vitest';
import type { Mesh, ShaderGraph } from '@naanouff/w3dts-core';
import valleyPuddleGraph from '../public/shader-graphs/ValleyPuddlePBR.json';
import puddleShader from '../public/shaders/shared/valley_puddle_functions.wgsl?raw';
import { RIVER } from '../src/mocup/layout';
import { resetGroundWear, setGrassFreeSpots, stampGroundWearSegment } from '../src/mocup/blockout/groundWear';
import { grassReliefHeight } from '../src/mocup/blockout/grassRelief';
import { createValleyPuddleMaterialOptions } from '../src/mocup/blockout/materials';
import {
  RAIN_PUDDLE_COUNT,
  RAIN_PUDDLE_LIFT,
  collectRainPuddleSites,
  createPuddleSheet,
  puddleLevel,
  puddleWaterline,
  rainPuddlesVisible,
} from '../src/mocup/blockout/rainPuddles';
import { valleyGroundHoldsPuddle } from '../src/mocup/blockout/valleyGroundLook';
import { sampleRiverHit } from '../src/mocup/blockout/valleyElevation';
import { bakeValley, sampleValleyHeight } from '../src/mocup/blockout/valleyHeight';
import { weatherLook } from '../src/mocup/weather';

const RUN = { deltaTime: 1 / 60, paused: false, pace: 1 };
const FIRE = { x: 0, z: 0, radius: 0.75 };

/** A camp walked for weeks: paths cross around the fire. */
function livedInCamp(): void {
  resetGroundWear();
  setGrassFreeSpots([FIRE]);
  for (let pass = 0; pass < 14; pass += 1) {
    for (const [fromX, fromZ, toX, toZ] of [[-5, 0, 6, 1], [0, -6, 1, 6], [-4, 4, 5, -4], [-4, 2, 5, 3]] as const) {
      stampGroundWearSegment(fromX, fromZ, toX, toZ, RUN);
    }
  }
}

describe('rain puddle sites', () => {
  beforeEach(() => {
    livedInCamp();
  });

  it('places every puddle on bare earth, off grass, water and buildings', () => {
    const sites = collectRainPuddleSites();

    expect(sites.length).toBe(RAIN_PUDDLE_COUNT);
    expect(sites.length).toBeGreaterThanOrEqual(8);
    expect(sites.length).toBeLessThanOrEqual(14);

    for (const site of sites) {
      expect(valleyGroundHoldsPuddle(site.x, site.z)).toBe(true);
      expect(grassReliefHeight(site.x, site.z)).toBe(0);
      expect(sampleRiverHit(site.x, site.z).dist).toBeGreaterThan(RIVER.waterHalfWidth + 0.3);
      expect(Math.hypot(site.x - FIRE.x, site.z - FIRE.z)).toBeGreaterThan(FIRE.radius);
    }
  });

  it('keeps meadow grass free of puddle sites', () => {
    expect(valleyGroundHoldsPuddle(18, 18)).toBe(false);
    expect(collectRainPuddleSites().some((site) => Math.hypot(site.x - 18, site.z - 18) < 4)).toBe(
      false
    );
  });

  it('covers the worn camp and a river bank', () => {
    const sites = collectRainPuddleSites();
    const village = sites.filter((site) => Math.hypot(site.x, site.z) < 6.5);
    const bank = sites.filter(
      (site) => sampleRiverHit(site.x, site.z).dist < RIVER.bankHalfWidth
    );

    expect(village.length).toBeGreaterThan(0);
    expect(bank.length).toBeGreaterThan(0);
  });

  it('leaves only the river banks wet while nobody has walked the valley', () => {
    resetGroundWear();
    const sites = collectRainPuddleSites();
    expect(sites.length).toBeGreaterThan(0);
    for (const site of sites) expect(sampleRiverHit(site.x, site.z).dist).toBeLessThan(RIVER.bankHalfWidth);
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

  it('only wets the ground while rain falls: rings stop with the drops', () => {
    const rain = valleyPuddleGraph.connections.find((edge) => edge.toNodeId === 'puddle_normal' && edge.toSocketId === 'rain');
    expect(rain?.fromNodeId).toBe('rain_prop');
  });
});

describe('rain puddle sheet', () => {
  const field = bakeValley();
  livedInCamp();
  const sheet = createPuddleSheet(field);

  beforeEach(() => {
    livedInCamp();
  });

  it('lies on the ground everywhere, slopes included', () => {
    const count = sheet.vertices.length / 20;
    expect(count).toBeGreaterThan(500);
    for (let index = 0; index < count; index += 1) {
      const [x, y, z] = sheet.vertices.slice(index * 20, index * 20 + 3) as unknown as [number, number, number];
      expect(Math.abs(y - RAIN_PUDDLE_LIFT - sampleValleyHeight(field, x, z))).toBeLessThan(0.02);
    }
  });

  it('shows no water on dry ground, then spreads as the rain goes on', () => {
    const wet = [0, 0.5, 0.75, 1].map((level) => pools(sheet, puddleWaterline(level)).wetVertices);
    expect(wet[0]).toBe(0);
    expect(wet[1]).toBeGreaterThan(0);
    expect(wet[2]).toBeGreaterThan(wet[1]!);
    expect(wet[3]).toBeGreaterThan(wet[2]!);
  });

  it('joins neighbouring puddles after a long rain', () => {
    const apart = pools(sheet, puddleWaterline(0.7)).count;
    const joined = pools(sheet, puddleWaterline(1)).count;
    expect(apart).toBeGreaterThanOrEqual(8);
    expect(joined).toBeLessThan(apart - 1);
    expect(joined).toBeGreaterThan(2);
  });

  it('never floods the fire nor the meadow', () => {
    for (let index = 0; index < sheet.vertices.length; index += 20) {
      if (sheet.vertices[index + 16]! < puddleWaterline(1)) continue;
      const x = sheet.vertices[index]!;
      const z = sheet.vertices[index + 2]!;
      expect(Math.hypot(x - FIRE.x, z - FIRE.z)).toBeGreaterThan(FIRE.radius - 0.3);
      const nearBareEarth = [0, 1, 2, 3, 4, 5, 6, 7].some((step) =>
        valleyGroundHoldsPuddle(x + Math.cos(step * 0.785) * 0.3, z + Math.sin(step * 0.785) * 0.3)
      );
      expect(nearBareEarth).toBe(true);
    }
  });
});

/** Les étendues d’eau séparées, à une ligne d’eau donnée. */
function pools({ vertices, indices }: Mesh, waterline: number): { count: number; wetVertices: number } {
  const wet = (index: number): boolean => vertices[index * 20 + 16]! > waterline;
  const parent = new Map<number, number>();
  const root = (index: number): number => {
    let at = index;
    while (parent.get(at) !== at) at = parent.get(at)!;
    return at;
  };
  for (let index = 0; index < vertices.length / 20; index += 1) if (wet(index)) parent.set(index, index);
  for (let index = 0; index < indices.length; index += 3) {
    const corners = [indices[index]!, indices[index + 1]!, indices[index + 2]!].filter(wet);
    for (const corner of corners.slice(1)) parent.set(root(corner), root(corners[0]!));
  }
  const roots = new Set([...parent.keys()].map(root));
  return { count: roots.size, wetVertices: parent.size };
}

function luma(color: unknown): number {
  if (!Array.isArray(color) || color.length < 3) return 1;
  const r = typeof color[0] === 'number' ? color[0] : 1;
  const g = typeof color[1] === 'number' ? color[1] : 1;
  const b = typeof color[2] === 'number' ? color[2] : 1;
  return (r + g + b) / 3;
}
