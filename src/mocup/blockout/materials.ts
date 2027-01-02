import {
  CORE_PBR_KHR_FLAGS,
  Material,
  type MaterialOptions,
  type ResourceManager,
  type ShaderGraph,
} from '@naanouff/w3dts-core';
import { vec3 } from 'gl-matrix';
import { draftGhostColor } from '../../gameView/buildPlacement';
import type { Rgb } from '../palette';
import { createAvatarGraph } from './avatarBody';
import { emptyGrassTramplers, type GrassTrampler } from './grassTrample';
import { createSnowGraph, followSeason, leaveSeason, resetSeasonMaterials } from './seasonMaterials';

type MaterialStore = {
  cache: Map<string, Material>;
  foliageMaterials: Array<{ material: Material; kind: FoliageKind }>;
  pbrGraph: ShaderGraph | null;
  snowGraph: ShaderGraph | null;
  avatarGraph: ShaderGraph | null;
  valleyGroundGraph: ShaderGraph | null;
  valleyGrassGraph: ShaderGraph | null;
  valleyFoliageGraph: ShaderGraph | null;
  valleyFoliageMaskGraph: ShaderGraph | null;
  valleyWaterGraph: ShaderGraph | null;
  valleyLilyGraph: ShaderGraph | null;
  valleyPuddleGraph: ShaderGraph | null;
  constructionGhostGraph: ShaderGraph | null;
  unlitGraph: ShaderGraph | null;
  foliageWindEnabled: boolean;
  /** Force de la tempête dans le feuillage, de 0 à 1. */
  foliageGale: number;
};

const STORE_KEY = Symbol.for('tison.materialStore');
const globalStore = globalThis as typeof globalThis & { [STORE_KEY]?: MaterialStore };
const state: MaterialStore = (globalStore[STORE_KEY] ??= {
  cache: new Map<string, Material>(),
  foliageMaterials: [],
  pbrGraph: null,
  snowGraph: null,
  avatarGraph: null,
  valleyGroundGraph: null,
  valleyGrassGraph: null,
  valleyFoliageGraph: null,
  valleyFoliageMaskGraph: null,
  valleyWaterGraph: null,
  valleyLilyGraph: null,
  valleyPuddleGraph: null,
  constructionGhostGraph: null,
  unlitGraph: null,
  foliageWindEnabled: true,
  foliageGale: 0,
});
const { cache, foliageMaterials } = state;

export type FoliageKind = 'flower' | 'bush' | 'tree' | 'iris' | 'rush' | 'evergreen' | 'bareTree';

export const FOLIAGE_WIND = {
  flower: 0.34,
  iris: 0.26,
  rush: 0.3,
  bush: 0.16,
  tree: 0.08,
  evergreen: 0.08,
  bareTree: 0.08,
} as const;

/** Ce que l’automne fait au feuillage : 1 roussit tout entier, 0 reste vert. */
const DECIDUOUS: Record<FoliageKind, number> = {
  flower: 0.9,
  iris: 0.9,
  rush: 1,
  bush: 0.75,
  tree: 1,
  evergreen: 0,
  bareTree: 1,
};

export type MatteMaterialOptions = {
  doubleSided?: boolean;
};

export function setPbrGraph(graph: ShaderGraph): void {
  state.pbrGraph = graph;
  state.snowGraph = createSnowGraph(graph);
  state.avatarGraph = createAvatarGraph(graph);
}

export function setValleyGroundGraph(graph: ShaderGraph): void {
  state.valleyGroundGraph = graph;
}

export function setValleyGrassGraph(graph: ShaderGraph): void {
  state.valleyGrassGraph = graph;
}

export function setValleyFoliageGraph(graph: ShaderGraph): void {
  state.valleyFoliageGraph = graph;
  state.valleyFoliageMaskGraph = graph.nodes.length > 0 ? createFoliageMaskGraph(graph) : null;
}

export function createFoliageMaskGraph(source: ShaderGraph): ShaderGraph {
  const keep = new Set<string>(['v_master']);
  let changed = true;
  while (changed) {
    changed = false;
    for (const edge of source.connections) {
      if (keep.has(edge.toNodeId) && !keep.has(edge.fromNodeId)) {
        keep.add(edge.fromNodeId);
        changed = true;
      }
    }
  }
  const vertexNodes = source.nodes.filter((node) => keep.has(node.id));
  const vertexConnections = source.connections.filter(
    (edge) => keep.has(edge.fromNodeId) && keep.has(edge.toNodeId)
  );
  return {
    id: 'ValleyFoliageMask',
    properties: {
      baseColor: { type: 'vec3f', defaultValue: [1, 1, 1], name: 'Color' },
      alpha: { type: 'f32', defaultValue: 1, name: 'Alpha' },
      alphaCutoff: { type: 'f32', defaultValue: 0.5, name: 'Alpha Cutoff' },
      windStrength: { type: 'f32', defaultValue: 0.16, name: 'Wind Strength' },
      gale: { type: 'f32', defaultValue: 0, name: 'Gale' },
      foliageMinY: { type: 'f32', defaultValue: -0.5, name: 'Foliage Min Y' },
      foliageHeight: { type: 'f32', defaultValue: 1, name: 'Foliage Height' },
    },
    nodes: [
      ...vertexNodes,
      {
        id: 'mask_color_prop',
        type: 'Property',
        position: { x: 0, y: 0 },
        stage: 'common',
        data: { propertyName: 'baseColor' },
        inputs: [],
        outputs: [{ id: 'out', name: 'Out', dataType: 'vec3f' }],
      },
      {
        id: 'mask_alpha_prop',
        type: 'Property',
        position: { x: 0, y: 0 },
        stage: 'common',
        data: { propertyName: 'alpha' },
        inputs: [],
        outputs: [{ id: 'out', name: 'Out', dataType: 'f32' }],
      },
      {
        id: 'mask_cutoff_prop',
        type: 'Property',
        position: { x: 0, y: 0 },
        stage: 'common',
        data: { propertyName: 'alphaCutoff' },
        inputs: [],
        outputs: [{ id: 'out', name: 'Out', dataType: 'f32' }],
      },
      {
        id: 'master',
        type: 'UnlitMasterNode',
        position: { x: 0, y: 0 },
        stage: 'fragment',
        inputs: [
          { id: 'albedo', name: 'Albedo', dataType: 'vec3f' },
          { id: 'alpha', name: 'Alpha', dataType: 'f32' },
          { id: 'alpha_cutoff', name: 'Cutoff', dataType: 'f32' },
        ],
        outputs: [],
      },
    ],
    connections: [
      ...vertexConnections,
      { fromNodeId: 'mask_color_prop', fromSocketId: 'out', toNodeId: 'master', toSocketId: 'albedo' },
      { fromNodeId: 'mask_alpha_prop', fromSocketId: 'out', toNodeId: 'master', toSocketId: 'alpha' },
      { fromNodeId: 'mask_cutoff_prop', fromSocketId: 'out', toNodeId: 'master', toSocketId: 'alpha_cutoff' },
    ],
  };
}

export function foliageMaskMaterial(
  resourceManager: ResourceManager,
  name: string,
  tag: 'hover' | 'selection',
  kind: FoliageKind,
  foliageMinY: number,
  foliageHeight: number
): Material {
  const cached = cache.get(name);
  if (cached) return cached;
  if (!state.valleyFoliageMaskGraph) {
    return maskMaterial(resourceManager, name, tag);
  }
  const material = new Material({
    name,
    shadingModel: 'unlit',
    shaderGraph: state.valleyFoliageMaskGraph,
    doubleSided: true,
    properties: {
      baseColor: [1, 1, 1],
      alpha: 1,
      alphaCutoff: 0.5,
      windStrength: foliageWindStrength(kind, state.foliageWindEnabled),
      gale: state.foliageGale,
      foliageMinY,
      foliageHeight,
      tag,
    },
  });
  resourceManager.uploadMaterial(material);
  cache.set(name, material);
  foliageMaterials.push({ material, kind });
  return material;
}

export function setValleyWaterGraph(graph: ShaderGraph): void {
  state.valleyWaterGraph = graph;
}

export function setValleyLilyGraph(graph: ShaderGraph): void {
  state.valleyLilyGraph = graph;
}

export function setValleyPuddleGraph(graph: ShaderGraph): void {
  state.valleyPuddleGraph = graph;
}

export function setConstructionGhostGraph(graph: ShaderGraph): void {
  state.constructionGhostGraph = graph;
}

export function setUnlitGraph(graph: ShaderGraph): void {
  state.unlitGraph = graph;
}

export function maskMaterial(
  resourceManager: ResourceManager,
  name: string,
  tag: 'hover' | 'selection',
  skinned?: { jointPaletteGpuBuffer: GPUBuffer }
): Material {
  const cached = cache.get(name);
  if (cached) return cached;
  if (!state.unlitGraph) {
    throw new Error('Le graphe unlit w3dts n’est pas chargé.');
  }
  const material = new Material({
    name,
    shadingModel: 'unlit',
    shaderGraph: state.unlitGraph,
    doubleSided: true,
    properties: {
      baseColor: [1, 1, 1],
      alpha: 1,
      alphaCutoff: 0.5,
      tag,
      ...(skinned
        ? { gpuSkinned: true, jointPaletteGpuBuffer: skinned.jointPaletteGpuBuffer }
        : {}),
    },
  });
  resourceManager.uploadMaterial(material);
  cache.set(name, material);
  return material;
}

export function setGhostDraftTint(
  resourceManager: ResourceManager,
  name: string,
  valid: boolean
): void {
  const material = cache.get(name);
  if (!material) return;
  const color = draftGhostColor(valid);
  const prev = material.properties.get('baseColor') as number[] | undefined;
  if (prev && prev[0] === color[0] && prev[1] === color[1] && prev[2] === color[2] && prev[3] === 0.46) return;
  material.properties.set('baseColor', [color[0], color[1], color[2], 0.46]);
  resourceManager.updateMaterialUniforms(material);
}

export function setConstructionGhostFill(
  resourceManager: ResourceManager,
  name: string,
  fillY: number
): void {
  const material = cache.get(name);
  if (!material || material.properties.get('fillY') === fillY) return;
  material.properties.set('fillY', fillY);
  resourceManager.updateMaterialUniforms(material);
}

export function foliageWindStrength(kind: FoliageKind, enabled: boolean): number {
  return enabled ? FOLIAGE_WIND[kind] : 0;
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
      ...(name === 'ValleyGrass'
        ? {
            windStrength: 0.22,
            ...Object.fromEntries(emptyGrassTramplers().map((none, index) => [`trampler${index}`, [...none]])),
          }
        : {}),
      // Sa propre passe, après l’herbe : le sol qu’elle cache n’est alors pas calculé.
      ...(name === 'ValleyGround' ? { tag: 'ground' } : {}),
      ...(name === 'ValleyGround' || name === 'ValleyGrass'
        ? {
            weatherWet: 0,
            season: [0, 0, 0, 0],
            heatZone: [0, 0, 0, 0],
            pathMaskTexture: null,
            baseColorTexture: null,
            emissiveTexture: null,
          }
        : {}),
    },
  };
}

/** Ce qui flotte et ride la rivière : d’abord les nénuphars, puis les canards. */
export const WATER_LILY_SLOTS = 8;
const WATER_FLOATERS = 11;

/** x, z, rayon, puis 0 pour un nénuphar, -1 pour un canard au repos, 10 + son cap pour un canard qui nage. */
export type WaterFloater = readonly [number, number, number, number];

export function setValleyWaterFloaters(
  resourceManager: ResourceManager,
  from: number,
  floaters: readonly WaterFloater[]
): void {
  const material = cache.get('ValleyWater');
  if (!material) return;
  for (const [index, floater] of floaters.entries()) {
    if (from + index < WATER_FLOATERS) material.properties.set(`floater${from + index}`, [...floater]);
  }
  resourceManager.updateMaterialUniforms(material);
}

export function createValleyWaterMaterialOptions(graph: ShaderGraph): MaterialOptions {
  return {
    name: 'ValleyWater',
    shadingModel: 'pbr',
    shaderGraph: graph,
    diffuseColor: vec3.fromValues(0.16, 0.42, 0.64),
    emissiveColor: vec3.fromValues(0.03, 0.08, 0.12),
    metallic: 0.02,
    roughness: 0.045,
    alphaMode: 'BLEND',
    doubleSided: true,
    properties: {
      baseColor: [0.16, 0.42, 0.64, 0.42],
      roughness: 0.045,
      metallic: 0.02,
      opacity: 0.42,
      ior: 1.33,
      transmissionFactor: 0.94,
      /** Profondeur d’eau que les rides déforment, en mètres. Plus que le lit réel, pour que l’effet se lise. */
      thicknessFactor: 1.8,
      weatherClear: 1,
      weatherRain: 0,
      skyHorizon: [0.6, 0.75, 0.9, 12],
      skyZenith: [0.38, 0.64, 0.92, 0],
      skyClouds: [0.5, 3.2, 0.012, 1.15],
      ...Object.fromEntries(Array.from({ length: WATER_FLOATERS }, (_, index) => [`floater${index}`, [0, 0, 0, 0]])),
      weatherIce: 0,
      waveAmplitude: 1,
      emissiveColor: [0.03, 0.08, 0.12, 1],
      pbrKhrExtensionFlags: {
        ...CORE_PBR_KHR_FLAGS,
        khrMaterialsIor: true,
        khrMaterialsTransmission: true,
      },
      tag: 'transparent',
    },
  };
}

export function createValleySourceWaterMaterialOptions(graph: ShaderGraph): MaterialOptions {
  const options = createValleyWaterMaterialOptions(graph);
  return {
    ...options,
    name: 'ValleySourceWater',
    properties: { ...options.properties, waveAmplitude: 0 },
  };
}

export function createValleyPuddleMaterialOptions(graph: ShaderGraph): MaterialOptions {
  return {
    name: 'ValleyPuddle',
    shadingModel: 'pbr',
    shaderGraph: graph,
    diffuseColor: vec3.fromValues(0.06, 0.09, 0.11),
    emissiveColor: vec3.fromValues(0, 0, 0),
    metallic: 0.02,
    roughness: 0.04,
    alphaMode: 'BLEND',
    doubleSided: true,
    properties: {
      baseColor: [0.06, 0.09, 0.11, 0.7],
      roughness: 0.04,
      metallic: 0.02,
      ior: 1.33,
      opacity: 0.7,
      emissiveColor: [0, 0, 0, 1],
      pbrKhrExtensionFlags: { ...CORE_PBR_KHR_FLAGS },
      waterline: 2,
      weatherRain: 0,
      tag: 'transparent',
    },
  };
}

export function valleyPuddleMaterial(resourceManager: ResourceManager): Material {
  const cached = cache.get('ValleyPuddle');
  if (cached) return cached;
  if (!state.valleyPuddleGraph) {
    throw new Error('Le graphe de flaque w3dts n’est pas chargé.');
  }

  const material = new Material(createValleyPuddleMaterialOptions(state.valleyPuddleGraph));
  resourceManager.uploadMaterial(material);
  cache.set('ValleyPuddle', material);
  return material;
}

export function valleyWaterMaterial(resourceManager: ResourceManager): Material {
  const cached = cache.get('ValleyWater');
  if (cached) return cached;
  if (!state.valleyWaterGraph) {
    throw new Error('Le graphe d’eau de vallée w3dts n’est pas chargé.');
  }

  const material = new Material(createValleyWaterMaterialOptions(state.valleyWaterGraph));
  resourceManager.uploadMaterial(material);
  cache.set('ValleyWater', material);
  return material;
}

export function valleySourceWaterMaterial(resourceManager: ResourceManager): Material {
  const cached = cache.get('ValleySourceWater');
  if (cached) return cached;
  if (!state.valleyWaterGraph) {
    throw new Error('Le graphe d’eau de vallée w3dts n’est pas chargé.');
  }

  const material = new Material(createValleySourceWaterMaterialOptions(state.valleyWaterGraph));
  resourceManager.uploadMaterial(material);
  cache.set('ValleySourceWater', material);
  return material;
}

export function setValleyPuddleWaterline(resourceManager: ResourceManager, waterline: number): void {
  const material = cache.get('ValleyPuddle');
  if (!material) return;
  material.properties.set('waterline', waterline);
  resourceManager.updateMaterialUniforms(material);
}

/** Part de pluie, de 0 à 1 : les ronds des gouttes sur la rivière et sur les flaques. */
export function setValleyWaterRain(resourceManager: ResourceManager, share: number): void {
  for (const name of ['ValleyWater', 'ValleyPuddle']) {
    const material = cache.get(name);
    if (!material) continue;
    material.properties.set('weatherRain', share);
    resourceManager.updateMaterialUniforms(material);
  }
}

/** Le ciel du moment, que la rivière reflète : mêmes couleurs, même soleil, mêmes nuages qu’au-dessus. */
export function setValleyWaterSky(
  resourceManager: ResourceManager,
  sky: {
    hour: number;
    horizon: readonly number[];
    zenith: readonly number[];
    clouds: { density: number; scale: number; speed: number; brightness: number };
  }
): void {
  const { density, scale, speed, brightness } = sky.clouds;
  for (const name of ['ValleyWater', 'ValleySourceWater']) {
    const material = cache.get(name);
    if (!material) continue;
    material.properties.set('skyHorizon', [...sky.horizon, sky.hour]);
    material.properties.set('skyZenith', [...sky.zenith, 0]);
    material.properties.set('skyClouds', [density, scale, speed, brightness]);
    resourceManager.updateMaterialUniforms(material);
  }
}

export function setValleyWaterCaustics(resourceManager: ResourceManager, share: number): void {
  for (const name of ['ValleyWater', 'ValleySourceWater']) {
    const material = cache.get(name);
    if (!material) continue;
    material.properties.set('weatherClear', share);
    resourceManager.updateMaterialUniforms(material);
  }
}

/** De l’eau libre à la glace, en part de 0 à 1 : plus elle prend, moins l’eau bouge. */
export function setValleyWaterIce(resourceManager: ResourceManager, share: number): void {
  for (const name of ['ValleyWater', 'ValleySourceWater']) {
    const material = cache.get(name);
    if (!material) continue;
    material.properties.set('weatherIce', share);
    if (name === 'ValleyWater') material.properties.set('waveAmplitude', 1 - share);
    resourceManager.updateMaterialUniforms(material);
  }
}

export function setValleyGrassTramplers(
  resourceManager: ResourceManager,
  tramplers: readonly GrassTrampler[]
): void {
  const material = cache.get('ValleyGrass');
  if (!material) return;
  tramplers.forEach((trampler, index) => material.properties.set(`trampler${index}`, [...trampler]));
  resourceManager.updateMaterialUniforms(material);
}

export function setValleyWeather(
  resourceManager: ResourceManager,
  wetness: number
): void {
  for (const name of ['ValleyGround', 'ValleyGrass'] as const) {
    const material = cache.get(name);
    if (!material) continue;
    material.properties.set('weatherWet', wetness);
    resourceManager.updateMaterialUniforms(material);
  }
}

export function setValleyHeatZone(
  resourceManager: ResourceManager,
  zone: readonly [number, number, number, number]
): void {
  for (const name of ['ValleyGround', 'ValleyGrass'] as const) {
    const material = cache.get(name);
    if (!material) continue;
    const current = material.properties.get('heatZone') as readonly number[] | undefined;
    if (current && zone.every((value, index) => value === current[index])) continue;
    material.properties.set('heatZone', [...zone]);
    resourceManager.updateMaterialUniforms(material);
  }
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
  if (!state.pbrGraph) {
    throw new Error('Le graphe PBR w3dts n’est pas chargé.');
  }

  const material = new Material(createMatteMaterialOptions(name, color, state.pbrGraph, emissive, extras));
  resourceManager.uploadMaterial(material);
  cache.set(name, material);
  return material;
}

export function valleyGroundMaterial(resourceManager: ResourceManager): Material {
  const cached = cache.get('ValleyGround');
  if (cached) return cached;
  if (!state.valleyGroundGraph) {
    throw new Error('Le graphe de sol de vallée w3dts n’est pas chargé.');
  }

  const material = new Material(createValleyGroundMaterialOptions(state.valleyGroundGraph));
  resourceManager.uploadMaterial(material);
  cache.set('ValleyGround', material);
  followSeason(resourceManager, material);
  return material;
}

export function valleyGrassMaterial(resourceManager: ResourceManager): Material {
  const cached = cache.get('ValleyGrass');
  if (cached) return cached;
  if (!state.valleyGrassGraph) {
    throw new Error('Le graphe d’herbe de vallée w3dts n’est pas chargé.');
  }

  const material = new Material(createValleyGrassMaterialOptions(state.valleyGrassGraph));
  resourceManager.uploadMaterial(material);
  cache.set('ValleyGrass', material);
  followSeason(resourceManager, material);
  return material;
}

export function createFoliageMaterialOptions(
  name: string,
  texture: GPUTexture,
  doubleSided: boolean,
  windStrength: number,
  graph: ShaderGraph,
  foliageMinY: number,
  foliageHeight: number
): MaterialOptions {
  const options = createMatteMaterialOptions(name, [1, 1, 1], graph, [0, 0, 0], { doubleSided });
  return {
    ...options,
    diffuseTexture: texture,
    properties: {
      ...options.properties,
      baseColorTexture: texture,
      windStrength,
      foliageMinY,
      foliageHeight,
      deciduous: 1,
      snowCanopy: 0,
      season: [0, 0, 0, 0],
    },
  };
}

export function foliageMaterial(
  resourceManager: ResourceManager,
  name: string,
  texture: GPUTexture,
  doubleSided: boolean,
  kind: FoliageKind,
  foliageMinY: number,
  foliageHeight: number
): Material {
  const cached = cache.get(name);
  if (cached) return cached;
  if (!state.valleyFoliageGraph) {
    throw new Error('Le graphe de feuillage de vallée w3dts n’est pas chargé.');
  }

  const material = new Material(
    createFoliageMaterialOptions(
      name,
      texture,
      doubleSided,
      FOLIAGE_WIND[kind],
      state.valleyFoliageGraph,
      foliageMinY,
      foliageHeight
    )
  );
  resourceManager.uploadMaterial(material);
  material.properties.set('gale', state.foliageGale);
  material.properties.set('deciduous', DECIDUOUS[kind]);
  material.properties.set('snowCanopy', kind === 'bareTree' ? 1 : 0);
  cache.set(name, material);
  foliageMaterials.push({ material, kind });
  followSeason(resourceManager, material);
  return material;
}

export function setFoliageWind(resourceManager: ResourceManager, enabled: boolean): void {
  state.foliageWindEnabled = enabled;
  for (const entry of foliageMaterials) {
    entry.material.properties.set('windStrength', foliageWindStrength(entry.kind, enabled));
    resourceManager.updateMaterialUniforms(entry.material);
  }
}

/** La tempête secoue le feuillage plus fort et plus vite. */
export function setFoliageGale(resourceManager: ResourceManager, gale: number): void {
  if (gale === state.foliageGale) return;
  state.foliageGale = gale;
  for (const { material } of foliageMaterials) {
    material.properties.set('gale', gale);
    resourceManager.updateMaterialUniforms(material);
  }
}

/** Le graphe standard, dont les sommets plient au vent : l’herbe haute d’un décor de cinématique. */
export function createTuftGraph(source: ShaderGraph): ShaderGraph {
  const position = { x: 0, y: 0 };
  const inputs = [
    { id: 'local', type: 'GetPosition', stage: 'vertex', dataType: 'vec3f' },
    { id: 'inst', type: 'GetInstancePosition', stage: 'vertex', dataType: 'vec3f' },
    { id: 'time', type: 'Time', stage: 'common', dataType: 'f32' },
    { id: 'windStrength', type: 'Property', stage: 'common', dataType: 'f32' },
    { id: 'gale', type: 'Property', stage: 'common', dataType: 'f32' },
  ] as const;
  return {
    ...source,
    id: `${source.id}Tuft`,
    properties: {
      ...source.properties,
      windStrength: { type: 'f32', defaultValue: 0, name: 'Wind Strength' },
      gale: { type: 'f32', defaultValue: 0, name: 'Gale' },
    },
    nodes: [
      ...source.nodes,
      ...inputs.map(({ id, type, stage, dataType }) => ({
        id: `tuft_${id}`,
        type,
        position,
        stage,
        ...(type === 'Property' ? { data: { propertyName: id } } : {}),
        inputs: [],
        outputs: [{ id: 'out', name: 'Out', dataType }],
      })),
      {
        id: 'tuft_fn',
        type: 'CustomFunction',
        position,
        stage: 'vertex',
        data: { functionName: 'wind_tuft' },
        inputs: inputs.map(({ id, dataType }) => ({ id, name: id, dataType })),
        outputs: [{ id: 'out', name: 'Out', dataType: 'vec3f' }],
      },
      {
        id: 'v_master',
        type: 'VertexMasterNode',
        position,
        stage: 'vertex',
        inputs: [{ id: 'position', name: 'Position', dataType: 'vec3f' }],
        outputs: [],
      },
    ],
    connections: [
      ...source.connections,
      ...inputs.map(({ id }) => ({ fromNodeId: `tuft_${id}`, fromSocketId: 'out', toNodeId: 'tuft_fn', toSocketId: id })),
      { fromNodeId: 'tuft_fn', fromSocketId: 'out', toNodeId: 'v_master', toSocketId: 'position' },
    ],
  };
}

export function tuftMaterial(resourceManager: ResourceManager): Material {
  const cached = cache.get('SetGrass');
  if (cached) return cached;
  if (!state.pbrGraph) throw new Error('Le graphe PBR w3dts n’est pas chargé.');
  const options = createMatteMaterialOptions('SetGrass', [1, 1, 1], createTuftGraph(state.pbrGraph), undefined, { doubleSided: true });
  const windStrength = foliageWindStrength('rush', state.foliageWindEnabled);
  const material = new Material({ ...options, properties: { ...options.properties, windStrength, gale: state.foliageGale } });
  resourceManager.uploadMaterial(material);
  cache.set('SetGrass', material);
  foliageMaterials.push({ material, kind: 'rush' });
  return material;
}

export function createLilyMaterialOptions(
  name: string,
  texture: GPUTexture,
  doubleSided: boolean,
  graph: ShaderGraph
): MaterialOptions {
  const options = createMatteMaterialOptions(name, [1, 1, 1], graph, [0, 0, 0], { doubleSided });
  return {
    ...options,
    diffuseTexture: texture,
    properties: {
      ...options.properties,
      baseColorTexture: texture,
    },
  };
}

export function lilyMaterial(
  resourceManager: ResourceManager,
  name: string,
  texture: GPUTexture,
  doubleSided: boolean
): Material {
  const cached = cache.get(name);
  if (cached) return cached;
  if (!state.valleyLilyGraph) {
    throw new Error('Le graphe de nénuphar w3dts n’est pas chargé.');
  }

  const material = new Material(createLilyMaterialOptions(name, texture, doubleSided, state.valleyLilyGraph));
  resourceManager.uploadMaterial(material);
  cache.set(name, material);
  return material;
}

/** Ce qui reste dehors et prend la neige : rochers, tas de bois, huttes, ateliers. */
export function outdoorMaterial(
  resourceManager: ResourceManager,
  name: string,
  texture: GPUTexture,
  doubleSided: boolean
): Material {
  const cached = cache.get(name);
  if (cached) return cached;
  if (!state.snowGraph) {
    throw new Error('Le graphe PBR w3dts n’est pas chargé.');
  }
  const options = createMatteMaterialOptions(name, [1, 1, 1], state.snowGraph, [0, 0, 0], { doubleSided });
  const material = new Material({
    ...options,
    diffuseTexture: texture,
    properties: { ...options.properties, baseColorTexture: texture, season: [0, 0, 0, 0] },
  });
  resourceManager.uploadMaterial(material);
  cache.set(name, material);
  followSeason(resourceManager, material);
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

/** `tinted` : une personne, dont la peau et les cheveux se reteintent. `morphs` : un visage qui joue. */
export type SkinnedLook = { tinted?: boolean; morphs?: { deltas: GPUBuffer; weights: GPUBuffer } };

export function skinnedPropMaterial(
  resourceManager: ResourceManager,
  name: string,
  texture: GPUTexture,
  doubleSided: boolean,
  jointPaletteGpuBuffer: GPUBuffer,
  { tinted = false, morphs }: SkinnedLook = {}
): Material {
  const graph = tinted ? state.avatarGraph : state.pbrGraph;
  if (!graph) {
    throw new Error('Le graphe PBR w3dts n’est pas chargé.');
  }

  const options = createMatteMaterialOptions(name, [1, 1, 1], graph, [0, 0, 0], { doubleSided });
  const material = new Material({
    ...options,
    diffuseTexture: texture,
    properties: {
      ...options.properties,
      baseColorTexture: texture,
      gpuSkinned: true,
      jointPaletteGpuBuffer,
      ...(tinted ? { skinTint: [1, 1, 1, 1], hairTint: [1, 1, 1, 1], eyeTint: [0, 0, 0, 0] } : {}),
      ...(morphs ? { gpuMorph: true, morphDeltaGpuBuffer: morphs.deltas, morphUniformGpuBuffer: morphs.weights } : {}),
    },
  });
  resourceManager.uploadMaterial(material);
  return material;
}

export function ghostMaterial(
  resourceManager: ResourceManager,
  name: string,
  color: Rgb,
  opacity: number
): Material {
  const cached = cache.get(name);
  if (cached) return cached;
  if (!state.constructionGhostGraph) {
    throw new Error('Le graphe de fantôme de chantier w3dts n’est pas chargé.');
  }

  const options = createMatteMaterialOptions(name, color, state.constructionGhostGraph, [0.18, 0.14, 0.08], {
    doubleSided: true,
  });
  const material = new Material({
    ...options,
    alphaMode: 'BLEND',
    properties: {
      ...options.properties,
      baseColor: [color[0], color[1], color[2], opacity],
      opacity,
      fillY: 999,
      fillSoftness: 0.04,
      tag: 'transparent',
    },
  });
  resourceManager.uploadMaterial(material);
  cache.set(name, material);
  return material;
}

/** Calque de l’atelier : une teinte à plat, sans éclairage. */
export function navOverlayMaterial(resourceManager: ResourceManager): Material {
  const name = 'NavMeshOverlay';
  const cached = cache.get(name);
  if (cached) return cached;
  if (!state.unlitGraph) {
    throw new Error('Le graphe unlit w3dts n’est pas chargé.');
  }

  const material = new Material({
    name,
    shadingModel: 'unlit',
    shaderGraph: state.unlitGraph,
    doubleSided: true,
    alphaMode: 'BLEND',
    properties: { baseColor: [0.12, 0.45, 0.92], alpha: 0.45, tag: 'transparent' },
  });
  resourceManager.uploadMaterial(material);
  cache.set(name, material);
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
  if (!state.pbrGraph) {
    throw new Error('Le graphe PBR w3dts n’est pas chargé.');
  }

  const options = createMatteMaterialOptions(name, [1, 1, 1], state.pbrGraph, [0, 0, 0], { doubleSided });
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

/** Une scène qui s’en va reprend ses matériaux : ni la saison, ni le vent, ni une autre scène ne doivent les retrouver. */
export function forgetMaterials(gone: ReadonlySet<Material>): void {
  for (const [name, material] of cache) if (gone.has(material)) cache.delete(name);
  const kept = foliageMaterials.filter(({ material }) => !gone.has(material));
  foliageMaterials.splice(0, foliageMaterials.length, ...kept);
  for (const material of gone) leaveSeason(material);
}

export function resetMaterialCache(): void {
  cache.clear();
  foliageMaterials.length = 0;
  resetSeasonMaterials();
  state.foliageWindEnabled = true;
  state.foliageGale = 0;
}
