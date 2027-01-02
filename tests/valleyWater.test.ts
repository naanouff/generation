import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { ShaderGraph } from '@naanouff/w3dts-core';
import valleyWaterGraph from '../public/shader-graphs/ValleyWaterPBR.json';
import pbrMaster from '../public/shaders/graph_templates/pbr_master_node.wgsl?raw';
import { createRiverMesh, RIVER_MESH_COLUMNS } from '../src/mocup/blockout/heightMesh';
import {
  createValleySourceWaterMaterialOptions,
  createValleyWaterMaterialOptions,
  WATER_LILY_SLOTS,
} from '../src/mocup/blockout/materials';
import { bakeValley, densifyRiverPath, sampleRiverWaterHeight, sampleValleyHeight } from '../src/mocup/blockout/valleyHeight';
import {
  sampleRiverHit,
  sampleRiverTerrainWaterHeight,
  sampleValleyElevation,
} from '../src/mocup/blockout/valleyElevation';
import { collectRiverBendStones } from '../src/mocup/blockout/riverStones';
import {
  sampleValleyWaterFoam,
  sampleValleyWaterLook,
  sampleValleyWaterOpacity,
  sampleValleyWaterTransmission,
} from '../src/mocup/blockout/valleyWaterLook';
import { RIVER, RIVER_FORD, RIVER_SPLINE } from '../src/mocup/layout';

describe('valley river water', () => {
  it('flows and ripples the river surface instead of a flat painted ribbon', () => {
    const graph = valleyWaterGraph as unknown as ShaderGraph & {
      nodes: Array<{ type: string }>;
      connections: Array<{ toNodeId: string; toSocketId: string }>;
    };

    expect(graph.id).toBe('ValleyWaterPBR');
    expect(graph.nodes.some((node) => node.type === 'Time')).toBe(true);
    expect(graph.nodes.some((node) => node.type === 'GetUV')).toBe(true);
    expect(graph.nodes.filter((node) => node.type === 'Sin').length).toBeGreaterThanOrEqual(4);
    expect(graph.nodes.some((node) => node.type === 'VertexMasterNode')).toBe(true);
    expect(graph.connections.some((edge) => edge.toNodeId === 'v_master' && edge.toSocketId === 'position')).toBe(
      true
    );
  });

  it('keeps the river material on the animated water graph', () => {
    const graph = { id: 'ValleyWaterPBR', nodes: [], connections: [] } as unknown as ShaderGraph;
    const options = createValleyWaterMaterialOptions(graph);

    expect(options.shaderGraph).toBe(graph);
    expect(options.doubleSided).toBe(true);
    expect(options.roughness).toBeLessThan(0.35);
  });

  it('keeps the river water transparent and reflective', () => {
    const graph = { id: 'ValleyWaterPBR', nodes: [], connections: [] } as unknown as ShaderGraph;
    const options = createValleyWaterMaterialOptions(graph);

    expect(options.alphaMode).toBe('BLEND');
    expect(options.properties?.opacity).toBeLessThan(0.72);
    expect(options.properties?.tag).toBe('transparent');
    expect(options.roughness).toBeLessThan(0.1);
  });

  it('refracts the riverbed through the water surface', () => {
    const graph = valleyWaterGraph as unknown as ShaderGraph & {
      nodes: Array<{ type: string; data?: { propertyName?: string } }>;
      connections: Array<{ toNodeId: string; toSocketId: string }>;
    };
    const options = createValleyWaterMaterialOptions(graph);
    const flags = options.properties?.pbrKhrExtensionFlags as
      | { khrMaterialsTransmission?: boolean; khrMaterialsIor?: boolean }
      | undefined;

    expect(options.properties?.transmissionFactor).toBeGreaterThan(0.55);
    expect(options.properties?.ior).toBeCloseTo(1.33, 2);
    expect(options.properties?.thicknessFactor).toBeGreaterThan(0.1);
    expect(flags?.khrMaterialsTransmission).toBe(true);
    expect(flags?.khrMaterialsIor).toBe(true);
    expect(graph.nodes.some((node) => node.data?.functionName === 'valley_water_transmission')).toBe(true);
    expect(graph.connections.some((edge) => edge.toNodeId === 'master' && edge.toSocketId === 'transmissionFactor')).toBe(
      true
    );
  });

  it('never lays the straight riverbed over the bent one', () => {
    expect(pbrMaster).not.toContain('nestedAlignAmt');
    expect(pbrMaster).toContain('T_view.xy - T_calm.xy');
    expect(pbrMaster).toContain('final_color = mix(bgParallax, final_color, final_alpha);');
  });

  it('draws clear-weather caustics on the river look', () => {
    const graph = valleyWaterGraph as unknown as ShaderGraph & {
      properties: Record<string, unknown>;
      nodes: Array<{ data?: { functionName?: string; propertyName?: string } }>;
    };

    expect(graph.properties.weatherClear).toBeDefined();
    expect(graph.nodes.some((node) => node.data?.propertyName === 'weatherClear')).toBe(true);
    expect(graph.nodes.some((node) => node.data?.functionName === 'valley_water_look')).toBe(true);
  });

  it('reads river UVs in the fragment look, not the vertex shader', () => {
    const graph = valleyWaterGraph as unknown as ShaderGraph & {
      nodes: Array<{ type: string; stage?: string }>;
    };
    const uvNodes = graph.nodes.filter((node) => node.type === 'GetUV');

    expect(uvNodes.length).toBeGreaterThan(0);
    expect(uvNodes.every((node) => node.stage === 'fragment')).toBe(true);
  });

  it('freezes every part of the look from one ice property', () => {
    for (const id of ['water_look', 'water_opacity', 'water_transmission', 'water_normal', 'water_roughness']) {
      const edge = valleyWaterGraph.connections.find((entry) => entry.toNodeId === id && entry.toSocketId === 'ice');
      expect(edge?.fromNodeId, id).toBe('ice_prop');
    }
    expect(valleyWaterGraph.properties.weatherIce.defaultValue).toBe(0);
  });

  it('foams the water where it meets the banks', () => {
    const graph = valleyWaterGraph as unknown as ShaderGraph & {
      nodes: Array<{ type: string; data?: { functionName?: string } }>;
      connections: Array<{ fromNodeId: string; toNodeId: string; toSocketId: string }>;
    };
    const shore = sampleValleyWaterFoam([0.002, 7.5], 1.4, [-6.4, 2.1, 0]);
    const center = sampleValleyWaterFoam([0.5, 7.5], 1.4, [-9, 2.1, 0]);

    expect(shore).toBeGreaterThan(0.42);
    expect(center).toBeLessThan(0.08);
    expect(graph.nodes.some((node) => node.type === 'GetWorldPosition')).toBe(true);
    expect(graph.nodes.some((node) => node.data?.functionName === 'valley_water_transmission')).toBe(true);
  });

  it('breaks into white water over the ford stones, and stays calm away from them', () => {
    const over = Array.from({ length: 60 }, (_, index) =>
      sampleValleyWaterFoam([0.3 + (index % 10) * 0.04, 33 + index * 0.05], 1.4, [RIVER_FORD.x, 2.1, RIVER_FORD.z])
    );
    expect(Math.max(...over)).toBeGreaterThan(0.4);
    expect(Math.min(...over)).toBeLessThan(0.1);
  });

  it('trails foam downstream of a stone, not upstream', () => {
    const stone = collectRiverBendStones(bakeValley())[1]!;
    const strongest = (side: 1 | -1): number => {
      let foam = 0;
      for (let along = 1.3; along < 2.6; along += 0.05) {
        for (let across = -1.4; across <= 1.4; across += 0.05) {
          foam = Math.max(foam, sampleValleyWaterFoam([0.5, 4], 1.1, [stone.x + across, 2, stone.z + side * along]));
        }
      }
      return foam;
    };
    expect(strongest(1)).toBeGreaterThan(0.3);
    expect(strongest(-1)).toBeLessThan(0.1);
  });

  it('feeds every part of the look with what floats on it', () => {
    for (const id of ['water_look', 'water_opacity', 'water_transmission', 'water_normal']) {
      const edge = valleyWaterGraph.connections.find((entry) => entry.toNodeId === id && entry.toSocketId === 'life');
      expect(edge?.fromNodeId, id).toBe('water_life');
    }
    const material = createValleyWaterMaterialOptions(valleyWaterGraph as unknown as ShaderGraph);
    for (let slot = 0; slot < WATER_LILY_SLOTS + 3; slot += 1) {
      expect(material.properties?.[`floater${slot}`]).toEqual([0, 0, 0, 0]);
      expect(valleyWaterGraph.connections.some((entry) => entry.fromNodeId === `floater${slot}_prop`)).toBe(true);
    }
  });

  it('mirrors the sky of the moment instead of a fixed glow', () => {
    const into = (node: string, socket: string) =>
      valleyWaterGraph.connections.find((entry) => entry.toNodeId === node && entry.toSocketId === socket)?.fromNodeId;
    expect(into('master', 'emission')).toBe('water_reflection');
    expect(into('water_reflection', 'horizon')).toBe('sky_horizon_prop');
    expect(into('water_reflection', 'zenith')).toBe('sky_zenith_prop');
    expect(into('water_reflection', 'clouds')).toBe('sky_clouds_prop');
    expect(into('water_reflection', 'normal')).toBe('water_normal');
  });

  it('opens rings on the river where rain falls', () => {
    const edge = valleyWaterGraph.connections.find((entry) => entry.toNodeId === 'water_normal' && entry.toSocketId === 'rain');
    expect(edge?.fromNodeId).toBe('rain_prop');
    expect(valleyWaterGraph.properties.weatherRain.defaultValue).toBe(0);
  });

  it('keeps the river waves and stills the source cascade water', () => {
    const graph = valleyWaterGraph as unknown as ShaderGraph & {
      nodes: Array<{ id: string; type: string; data?: { propertyName?: string } }>;
      connections: Array<{ fromNodeId: string; toNodeId: string }>;
    };
    const amplitude = graph.nodes.find(
      (node) => node.type === 'Property' && node.data?.propertyName === 'waveAmplitude'
    );

    expect(amplitude).toBeDefined();
    expect(graph.connections.some((link) => link.fromNodeId === amplitude!.id)).toBe(true);
    expect(createValleyWaterMaterialOptions(graph).properties?.waveAmplitude).toBe(1);
    expect(createValleySourceWaterMaterialOptions(graph).properties?.waveAmplitude).toBe(0);
  });

  it('turns the water white where it falls down a cascade step', () => {
    const wgsl = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), '../public/shaders/shared/valley_water_functions.wgsl')
    ).toString();
    const falling = sampleValleyWaterFoam([0.5, 3], 1.2, [-9, 2.1, 0], 0.9);
    const flat = sampleValleyWaterFoam([0.5, 3], 1.2, [-9, 2.1, 0], 0);

    expect(falling).toBeGreaterThan(0.6);
    expect(flat).toBeLessThan(0.08);
    expect(wgsl).toMatch(/dpdx\(world_pos\)/);
    expect(wgsl).toMatch(/dpdy\(world_pos\)/);
  });

  it('foams the water where it meets the bend stones', () => {
    const stone = collectRiverBendStones(bakeValley())[0];
    expect(stone).toBeDefined();
    if (!stone) return;

    const contact = sampleValleyWaterFoam([0.42, 4], 1.1, [stone.x + 0.35, stone.y + 0.2, stone.z]);
    const open = sampleValleyWaterFoam([0.5, 4], 1.1, [-9, 2.1, 6]);

    expect(contact).toBeGreaterThan(0.38);
    expect(open).toBeLessThan(0.1);
  });

  it('keeps bank water crystalline and the deeper center greener and less transparent', () => {
    const water = sampleRiverWaterHeight(-10, 6);
    const hit = sampleRiverHit(-10, 6);
    const bank: [number, number, number] = [hit.x + 2.25, water, hit.z];
    const center: [number, number, number] = [hit.x, water, hit.z];
    const bankLook = sampleValleyWaterLook([0.2, 6], 0.4, 0, bank);
    const centerLook = sampleValleyWaterLook([0.5, 6], 0.4, 0, center);

    expect(sampleValleyElevation(bank[0], bank[2])).toBeLessThan(water);
    expect(water - sampleValleyElevation(center[0], center[2])).toBeGreaterThan(
      water - sampleValleyElevation(bank[0], bank[2]) + 0.08
    );
    expect(bankLook[2]).toBeGreaterThan(bankLook[1]);
    expect(bankLook[2]).toBeGreaterThan(centerLook[2]);
    expect(centerLook[1]).toBeGreaterThan(centerLook[2]);
    expect(sampleValleyWaterOpacity([0.2, 6], 0.4, bank)).toBeLessThan(
      sampleValleyWaterOpacity([0.5, 6], 0.4, center) - 0.12
    );
    expect(sampleValleyWaterTransmission([0.2, 6], 0.4, bank)).toBeGreaterThan(
      sampleValleyWaterTransmission([0.5, 6], 0.4, center) + 0.15
    );
  });

  it('flows the river along the bed UVs and foams the banks', () => {
    const graph = valleyWaterGraph as unknown as ShaderGraph & {
      nodes: Array<{ type: string; data?: { functionName?: string } }>;
      connections: Array<{ toNodeId: string; toSocketId: string }>;
    };

    expect(graph.nodes.some((node) => node.type === 'GetUV')).toBe(true);
    expect(graph.nodes.some((node) => node.data?.functionName === 'valley_water_look')).toBe(true);
    expect(graph.nodes.some((node) => node.data?.functionName === 'valley_water_opacity')).toBe(true);
    expect(graph.nodes.some((node) => node.data?.functionName === 'valley_water_normal')).toBe(true);
    expect(graph.connections.some((edge) => edge.toNodeId === 'master' && edge.toSocketId === 'opacity')).toBe(
      true
    );
    expect(graph.connections.some((edge) => edge.toNodeId === 'master' && edge.toSocketId === 'normal')).toBe(
      true
    );
  });

  it('lowers the water plane fifty centimeters below the previous river level', () => {
    expect(RIVER.waterUpstream).toBeCloseTo(2.28, 5);
    expect(RIVER.waterDownstream).toBeCloseTo(1.92, 5);
    expect(sampleRiverWaterHeight(-10, -36)).toBeCloseTo(2.28, 5);
    expect(sampleRiverWaterHeight(-3, 36)).toBeCloseTo(1.92, 5);
  });

  it('keeps the banks above the lowered water and the bed below it', () => {
    const field = bakeValley();
    const water = sampleRiverWaterHeight(-9, 0);
    const bed = sampleValleyHeight(field, -9, 0);
    const leftBank = sampleValleyHeight(field, -9 - 4.6, 0);
    const rightBank = sampleValleyHeight(field, -9 + 4.6, 0);

    expect(bed).toBeLessThan(water - 0.2);
    expect(leftBank).toBeGreaterThan(water + 0.45);
    expect(rightBank).toBeGreaterThan(water + 0.45);
  });

  it('keeps the bank profile in place so the lowered water sits about fifty centimeters below the old waterline', () => {
    const field = bakeValley();
    const water = sampleRiverWaterHeight(-9, 0);
    const terrainWater = sampleRiverTerrainWaterHeight(-9, 0);
    const nearBank = sampleValleyHeight(field, -9 + 3.4, 0);
    const farBank = sampleValleyHeight(field, -9 + 4.6, 0);

    expect(terrainWater - water).toBeCloseTo(0.5, 5);
    expect(nearBank).toBeGreaterThan(water + 0.42);
    expect(nearBank).toBeLessThan(terrainWater + 0.12);
    expect(farBank).toBeGreaterThan(water + 0.7);
    expect(farBank).toBeLessThan(terrainWater + 0.5);
  });

  it('spreads the water plane wider than the river banks', () => {
    const field = bakeValley();
    const mesh = createRiverMesh(field, RIVER_SPLINE, RIVER.waterHalfWidth);
    const path = densifyRiverPath(RIVER_SPLINE, 8);
    const stride = 20;
    const row = RIVER_MESH_COLUMNS + 1;

    for (let i = 2; i < path.length - 2; i += 7) {
      const point = path[i];
      if (!point) continue;
      const left = i * row * stride;
      const right = left + RIVER_MESH_COLUMNS * stride;
      const leftX = mesh.vertices[left] ?? 0;
      const leftZ = mesh.vertices[left + 2] ?? 0;
      const rightX = mesh.vertices[right] ?? 0;
      const rightZ = mesh.vertices[right + 2] ?? 0;
      expect(Math.hypot(leftX - point.x, leftZ - point.z)).toBeGreaterThan(RIVER.bankHalfWidth);
      expect(Math.hypot(rightX - point.x, rightZ - point.z)).toBeGreaterThan(RIVER.bankHalfWidth);
    }
  });

  it('tessellates the river across the bed so the waves can bend', () => {
    expect(RIVER_MESH_COLUMNS).toBeGreaterThanOrEqual(6);
    const mesh = createRiverMesh(bakeValley(), RIVER_SPLINE, RIVER.waterHalfWidth);
    const path = densifyRiverPath(RIVER_SPLINE, 8);

    expect(mesh.vertices.length / 20).toBe(path.length * (RIVER_MESH_COLUMNS + 1));
  });

  it('writes river UVs across the banks and downstream along the bed', () => {
    const mesh = createRiverMesh(bakeValley(), RIVER_SPLINE, RIVER.waterHalfWidth);
    const row = (RIVER_MESH_COLUMNS + 1) * 20;
    const firstU = mesh.vertices[3] ?? -1;
    const lastU = mesh.vertices[row - 20 + 3] ?? -1;
    const firstV = mesh.vertices[4] ?? -1;
    const last = mesh.vertices.length - 20;
    const lastV = mesh.vertices[last + 4] ?? -1;

    expect(Math.min(firstU, lastU)).toBeLessThan(0.05);
    expect(Math.max(firstU, lastU)).toBeGreaterThan(0.95);
    expect(firstV).toBeCloseTo(0, 5);
    expect(lastV).toBeGreaterThan(40);
  });
});
