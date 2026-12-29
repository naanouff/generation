import type { Material, ResourceManager, ShaderGraph } from '@naanouff/w3dts-core';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import pbrGraph from '../public/shader-graphs/ValleyFoliagePBR.json';
import { BALANCE } from '../src/game/balance';
import { FIRST_SPRING_DAY } from '../src/game/clock';
import { inBloom, type MeadowScatterInstance } from '../src/mocup/blockout/meadowScatter';
import { parsePropGlb } from '../src/mocup/blockout/hutGlb';
import {
  createSnowGraph,
  followSeason,
  resetSeasonMaterials,
  setSeasonOnMaterials,
} from '../src/mocup/blockout/seasonMaterials';
import { createSeasonScene, syncSeasonScene } from '../src/mocup/scene/seasonScene';
import { seasonLookAt } from '../src/gameView/seasonLook';

const firstWinterDay = BALANCE.lateSummerDays + BALANCE.autumnDays + 1;

function fakeMaterial(): Material {
  return { properties: new Map<string, unknown>() } as unknown as Material;
}

function targets() {
  return {
    resourceManager: { updateMaterialUniforms: vi.fn() } as unknown as ResourceManager,
    meadow: { syncWear: vi.fn(), setBloom: vi.fn() },
    river: { setSeason: vi.fn() },
  };
}

describe('season on the scene', () => {
  afterEach(() => resetSeasonMaterials());

  it('dresses a building raised in midwinter with the snow already there', () => {
    const { resourceManager } = targets();
    const look = seasonLookAt(firstWinterDay + 4, 12);
    setSeasonOnMaterials(resourceManager, look);
    const hut = fakeMaterial();
    followSeason(resourceManager, hut);
    expect((hut.properties.get('season') as number[])[1]).toBeCloseTo(1, 1);
  });

  it('writes to the scene only when the season has moved', () => {
    const scene = createSeasonScene();
    const goal = targets();
    syncSeasonScene(scene, { day: firstWinterDay + 4, hour: 12 }, goal);
    syncSeasonScene(scene, { day: firstWinterDay + 4, hour: 12 }, goal);
    expect(goal.meadow.setBloom).toHaveBeenCalledTimes(1);
    expect(goal.river.setSeason).toHaveBeenCalledTimes(1);
    expect(goal.river.setSeason).toHaveBeenCalledWith(0, true);
  });

  it('thaws the valley over the first days of spring', () => {
    const scene = createSeasonScene();
    const goal = targets();
    expect(syncSeasonScene(scene, { day: FIRST_SPRING_DAY, hour: 0 }, goal).snow).toBeGreaterThan(0.5);
    const after = syncSeasonScene(scene, { day: FIRST_SPRING_DAY + 3, hour: 0 }, goal);
    expect(after.snow).toBe(0);
    expect(after.leaves).toBe(1);
  });

  it('lays the snow on the colour before the light', () => {
    const graph = createSnowGraph(pbrGraph as unknown as ShaderGraph);
    const albedo = graph.connections.filter((edge) => edge.toNodeId === 'master' && edge.toSocketId === 'albedo');
    expect(albedo).toHaveLength(1);
    expect(albedo[0]!.fromNodeId).toBe('season_fn');
    expect(graph.properties).toHaveProperty('season');
  });

  it('withers the meadow flowers one after the other and spares the reeds', () => {
    const plants = [0, 1, 2, 3, 4, 5].map((x) => ({ kind: 'flower', x, z: x * 2, scale: 1 })) as MeadowScatterInstance[];
    const rush = { kind: 'rush', x: 9, z: 9, scale: 1 } as unknown as MeadowScatterInstance;
    const half = inBloom([...plants, rush], 0.4);
    expect(new Set(half.map((plant) => plant.scale.toFixed(3))).size).toBeGreaterThan(2);
    expect(inBloom([...plants, rush], 0)).toEqual([rush]);
    expect(inBloom(plants, 1)).toEqual(plants);
  });

  it('stands the bare tree exactly where the leafy one stands', () => {
    const file = readFileSync('public/models/r8-v12-arbre-hiver.glb');
    const { vertices, min, max } = parsePropGlb(
      file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer
    );
    const stride = 20;
    const trunk: Array<[number, number]> = [];
    for (let at = 0; at < vertices.length; at += stride) {
      const share = (vertices[at + 1]! - min[1]) / (max[1] - min[1]);
      if (share > 0.1 && share < 0.2) trunk.push([vertices[at]!, vertices[at + 2]!]);
    }
    for (const axis of [0, 1] as const) {
      const values = trunk.map((point) => point[axis]);
      expect(Math.abs(Math.min(...values) + Math.max(...values)) / 2).toBeLessThan(0.04);
    }
  });
});
