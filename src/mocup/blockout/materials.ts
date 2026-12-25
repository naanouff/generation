import {
  CORE_PBR_KHR_FLAGS,
  Material,
  type MaterialOptions,
  type ResourceManager,
  type ShaderGraph,
} from '@naanouff/w3dts-core';
import { vec3 } from 'gl-matrix';
import type { Rgb } from '../palette';

const cache = new Map<string, Material>();
let pbrGraph: ShaderGraph | null = null;
let valleyGroundGraph: ShaderGraph | null = null;
let valleyGrassGraph: ShaderGraph | null = null;

export type MatteMaterialOptions = {
  doubleSided?: boolean;
};

export function setPbrGraph(graph: ShaderGraph): void {
  pbrGraph = graph;
}

export function setValleyGroundGraph(graph: ShaderGraph): void {
  valleyGroundGraph = graph;
}

export function setValleyGrassGraph(graph: ShaderGraph): void {
  valleyGrassGraph = graph;
}

export function createValleyGroundMaterialOptions(graph: ShaderGraph): MaterialOptions {
  return createMatteMaterialOptions('ValleyGround', [1, 1, 1], graph);
}

export function createValleyGrassMaterialOptions(graph: ShaderGraph): MaterialOptions {
  return createMatteMaterialOptions('ValleyGrass', [1, 1, 1], graph, [0, 0, 0], {
    doubleSided: true,
  });
}

export function createMatteMaterialOptions(
  name: string,
  color: Rgb,
  graph: ShaderGraph,
  emissive?: Rgb,
  extras?: MatteMaterialOptions
): MaterialOptions {
  const glow = emissive ?? ([0, 0, 0] as Rgb);
  return {
    name,
    shadingModel: 'pbr',
    shaderGraph: graph,
    diffuseColor: vec3.fromValues(color[0], color[1], color[2]),
    emissiveColor: vec3.fromValues(glow[0], glow[1], glow[2]),
    metallic: 0,
    roughness: 0.92,
    doubleSided: extras?.doubleSided ?? false,
    properties: {
      baseColor: [color[0], color[1], color[2], 1],
      roughness: 0.92,
      metallic: 0,
      emissiveColor: [glow[0], glow[1], glow[2], 1],
      pbrKhrExtensionFlags: { ...CORE_PBR_KHR_FLAGS },
      ...(name === 'ValleyGrass' ? { windStrength: 0.22 } : {}),
    },
  };
}

export function matteMaterial(
  resourceManager: ResourceManager,
  name: string,
  color: Rgb,
  emissive?: Rgb,
  extras?: MatteMaterialOptions
): Material {
  const cached = cache.get(name);
  if (cached) return cached;
  if (!pbrGraph) {
    throw new Error('Le graphe PBR w3dts n’est pas chargé.');
  }

  const material = new Material(createMatteMaterialOptions(name, color, pbrGraph, emissive, extras));
  resourceManager.uploadMaterial(material);
  cache.set(name, material);
  return material;
}

export function valleyGroundMaterial(resourceManager: ResourceManager): Material {
  const cached = cache.get('ValleyGround');
  if (cached) return cached;
  if (!valleyGroundGraph) {
    throw new Error('Le graphe de sol de vallée w3dts n’est pas chargé.');
  }

  const material = new Material(createValleyGroundMaterialOptions(valleyGroundGraph));
  resourceManager.uploadMaterial(material);
  cache.set('ValleyGround', material);
  return material;
}

export function valleyGrassMaterial(resourceManager: ResourceManager): Material {
  const cached = cache.get('ValleyGrass');
  if (cached) return cached;
  if (!valleyGrassGraph) {
    throw new Error('Le graphe d’herbe de vallée w3dts n’est pas chargé.');
  }

  const material = new Material(createValleyGrassMaterialOptions(valleyGrassGraph));
  resourceManager.uploadMaterial(material);
  cache.set('ValleyGrass', material);
  return material;
}

export function propMaterial(
  resourceManager: ResourceManager,
  name: string,
  texture: GPUTexture,
  doubleSided: boolean
): Material {
  return hutMaterial(resourceManager, name, texture, doubleSided);
}

export function skinnedPropMaterial(
  resourceManager: ResourceManager,
  name: string,
  texture: GPUTexture,
  doubleSided: boolean,
  jointPaletteGpuBuffer: GPUBuffer
): Material {
  if (!pbrGraph) {
    throw new Error('Le graphe PBR w3dts n’est pas chargé.');
  }

  const options = createMatteMaterialOptions(name, [1, 1, 1], pbrGraph, [0, 0, 0], { doubleSided });
  const material = new Material({
    ...options,
    diffuseTexture: texture,
    properties: {
      ...options.properties,
      baseColorTexture: texture,
      gpuSkinned: true,
      jointPaletteGpuBuffer,
    },
  });
  resourceManager.uploadMaterial(material);
  return material;
}

export function hutMaterial(
  resourceManager: ResourceManager,
  name: string,
  texture: GPUTexture,
  doubleSided: boolean
): Material {
  const cached = cache.get(name);
  if (cached) return cached;
  if (!pbrGraph) {
    throw new Error('Le graphe PBR w3dts n’est pas chargé.');
  }

  const options = createMatteMaterialOptions(name, [1, 1, 1], pbrGraph, [0, 0, 0], { doubleSided });
  const material = new Material({
    ...options,
    diffuseTexture: texture,
    properties: {
      ...options.properties,
      baseColorTexture: texture,
    },
  });
  resourceManager.uploadMaterial(material);
  cache.set(name, material);
  return material;
}

export function resetMaterialCache(): void {
  cache.clear();
}
