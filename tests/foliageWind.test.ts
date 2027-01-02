import { describe, expect, it, vi } from 'vitest';
import { validateShaderGraphShape, type ResourceManager, type ShaderGraph } from '@naanouff/w3dts-core';
import valleyFoliageGraph from '../public/shader-graphs/ValleyFoliagePBR.json';
import {
  FOLIAGE_WIND,
  createFoliageMaskGraph,
  createFoliageMaterialOptions,
  createTuftGraph,
  foliageMaskMaterial,
  foliageWindStrength,
  resetMaterialCache,
  setFoliageGale,
  setFoliageWind,
  setValleyFoliageGraph,
} from '../src/mocup/blockout/materials';
import pbrGraph from '../public/shader-graphs/PBRGraph.json';
import { meadowScatterSways } from '../src/mocup/blockout/meadowScatter';

describe('valley foliage wind', () => {
  it('bends flowers, bushes and trees with the same traveling wind as the meadow', () => {
    const graph = valleyFoliageGraph as unknown as ShaderGraph & {
      nodes: Array<{ type: string; data?: { propertyName?: string } }>;
      connections: Array<{ toNodeId: string; toSocketId: string }>;
    };

    expect(graph.id).toBe('ValleyFoliagePBR');
    expect(graph.nodes.some((node) => node.type === 'VertexMasterNode')).toBe(true);
    expect(graph.nodes.some((node) => node.type === 'Time')).toBe(true);
    expect(graph.nodes.some((node) => node.type === 'GetInstancePosition')).toBe(true);
    expect(graph.nodes.some((node) => node.type === 'Sin')).toBe(true);
    expect(graph.nodes.some((node) => node.type === 'TextureSample')).toBe(true);
    expect(
      graph.nodes.some((node) => node.type === 'Property' && node.data?.propertyName === 'windStrength')
    ).toBe(true);
    expect(
      graph.nodes.some((node) => node.type === 'Property' && node.data?.propertyName === 'foliageMinY')
    ).toBe(true);
    expect(
      graph.nodes.some((node) => node.type === 'Property' && node.data?.propertyName === 'foliageHeight')
    ).toBe(true);
    expect(graph.connections.some((edge) => edge.toNodeId === 'v_master' && edge.toSocketId === 'position')).toBe(
      true
    );
  });

  it('sways flowers most, then bushes, then trees, and leaves stones still', () => {
    expect(foliageWindStrength('flower', true)).toBe(FOLIAGE_WIND.flower);
    expect(foliageWindStrength('bush', true)).toBe(FOLIAGE_WIND.bush);
    expect(foliageWindStrength('tree', true)).toBe(FOLIAGE_WIND.tree);
    expect(FOLIAGE_WIND.flower).toBeGreaterThan(FOLIAGE_WIND.bush);
    expect(FOLIAGE_WIND.bush).toBeGreaterThan(FOLIAGE_WIND.tree);
    expect(foliageWindStrength('flower', false)).toBe(0);
    expect(meadowScatterSways('flower')).toBe(true);
    expect(meadowScatterSways('pebble')).toBe(false);
  });

  it('binds the foliage texture and wind strength on the animated material', () => {
    const graph = { id: 'ValleyFoliagePBR', nodes: [], connections: [] } as unknown as ShaderGraph;
    const texture = { label: 'flower' } as unknown as GPUTexture;
    const options = createFoliageMaterialOptions(
      'Flower',
      texture,
      true,
      FOLIAGE_WIND.flower,
      graph,
      -0.29,
      0.59
    );

    expect(options.shaderGraph).toBe(graph);
    expect(options.doubleSided).toBe(true);
    expect(options.properties?.baseColorTexture).toBe(texture);
    expect(options.properties?.windStrength).toBe(FOLIAGE_WIND.flower);
    expect(options.properties?.foliageMinY).toBe(-0.29);
    expect(options.properties?.foliageHeight).toBe(0.59);
  });

  it('builds a valid w3dts foliage mask shader graph that keeps vertex wind sway and syncs wind toggle', () => {
    resetMaterialCache();
    const maskGraph = createFoliageMaskGraph(valleyFoliageGraph as unknown as ShaderGraph);
    const validation = validateShaderGraphShape(maskGraph);

    expect(validation.valid).toBe(true);
    expect(maskGraph.id).toBe('ValleyFoliageMask');
    expect(maskGraph.nodes.some((node) => node.type === 'VertexMasterNode')).toBe(true);
    expect(maskGraph.nodes.some((node) => node.type === 'UnlitMasterNode')).toBe(true);
    expect(maskGraph.nodes.some((node) => node.type === 'PBRMasterNode')).toBe(false);
    expect(maskGraph.nodes.some((node) => node.type === 'TextureSample')).toBe(false);

    const updateMaterialUniforms = vi.fn();
    const resourceManager = {
      uploadMaterial() {},
      updateMaterialUniforms,
    } as unknown as ResourceManager;
    setValleyFoliageGraph(valleyFoliageGraph as unknown as ShaderGraph);

    const mat = foliageMaskMaterial(resourceManager, 'MaskTreeHover', 'hover', 'tree', -0.5, 1);
    expect(mat.properties.get('tag')).toBe('hover');
    expect(mat.properties.get('windStrength')).toBe(FOLIAGE_WIND.tree);

    setFoliageWind(resourceManager, false);
    expect(mat.properties.get('windStrength')).toBe(0);
    expect(updateMaterialUniforms).toHaveBeenCalledWith(mat);
  });
});

describe('a storm in the leaves', () => {
  it('reaches every swaying material at once, and only when it changes', () => {
    resetMaterialCache();
    const updateMaterialUniforms = vi.fn();
    const resourceManager = { uploadMaterial() {}, updateMaterialUniforms } as unknown as ResourceManager;
    setValleyFoliageGraph(valleyFoliageGraph as unknown as ShaderGraph);
    const tree = foliageMaskMaterial(resourceManager, 'StormTree', 'hover', 'tree', 0, 1);
    setFoliageGale(resourceManager, 1);
    setFoliageGale(resourceManager, 1);
    expect(tree.properties.get('gale')).toBe(1);
    expect(updateMaterialUniforms).toHaveBeenCalledTimes(1);
    resetMaterialCache();
  });

  it('bends the tall grass of a set without touching its look', () => {
    const graph = createTuftGraph(pbrGraph as unknown as ShaderGraph);
    expect(validateShaderGraphShape(graph).valid).toBe(true);
    expect(graph.connections).toEqual(expect.arrayContaining([expect.objectContaining({ fromNodeId: 'tuft_fn', toNodeId: 'v_master' })]));
    expect(graph.nodes.length).toBe(pbrGraph.nodes.length + 7);
  });
});
