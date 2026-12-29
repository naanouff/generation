import { describe, expect, it } from 'vitest';
import type { ResourceManager, ShaderGraph } from '@naanouff/w3dts-core';
import {
  createMatteMaterialOptions,
  resetMaterialCache,
  setConstructionGhostGraph,
  setPbrGraph,
} from '../src/mocup/blockout/materials';

const graph = { id: 'StandardPBR', nodes: [], connections: [] } as unknown as ShaderGraph;
const ghostGraph = { id: 'ConstructionGhostPBR', nodes: [], connections: [] } as unknown as ShaderGraph;

describe('mockup PBR materials', () => {
  it('binds the published PBR graph so w3dts can compile a draw pipeline', () => {
    const options = createMatteMaterialOptions('ValleyGrass', [0.34, 0.62, 0.28], graph);

    expect(options.shaderGraph).toBe(graph);
    expect(options.shadingModel).toBe('pbr');
    expect(options.properties?.baseColor).toEqual([0.34, 0.62, 0.28, 1]);
    expect(options.properties?.roughness).toBe(0.92);
    expect(options.properties?.metallic).toBe(0);
  });

  it('keeps loaded shader graphs and material cache shared across Vite HMR module URLs', async () => {
    setPbrGraph(graph);
    setConstructionGhostGraph(ghostGraph);
    const secondUrl = '../src/mocup/blockout/' + 'materials.ts?hmr=1';
    const reloaded = (await import(/* @vite-ignore */ secondUrl)) as typeof import('../src/mocup/blockout/materials');
    const resources = {
      uploadMaterial() {},
      updateMaterialUniforms() {},
    } as unknown as ResourceManager;

    expect(reloaded.ghostMaterial(resources, 'HutDraftGhost', [0.96, 0.88, 0.7], 0.46).shaderGraph).toBe(ghostGraph);
    expect(reloaded.matteMaterial(resources, 'DraftHelperValid', [0.86, 0.72, 0.28]).shaderGraph).toBe(graph);
    resetMaterialCache();
  });
});
