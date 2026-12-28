import type { Engine, Material, ResourceManager, ShaderGraph } from '@naanouff/w3dts-core';
import type { SeasonLook } from '../../gameView/seasonLook';

type SeasonUniform = [number, number, number, number];
type SeasonStore = { uniform: SeasonUniform; materials: Set<Material> };

const STORE_KEY = Symbol.for('tison.seasonMaterials');
const globalStore = globalThis as typeof globalThis & { [STORE_KEY]?: SeasonStore };
const store: SeasonStore = (globalStore[STORE_KEY] ??= { uniform: [0, 0, 0, 0], materials: new Set() });

const FINENESS = 256;

export async function registerSeasonFunctions(engine: Engine): Promise<void> {
  const { functionLibrary } = engine.pipelineManager.getShaderGraphCompiler() as unknown as {
    functionLibrary: { registerModule: (name: string, url: string, functionNames: string[]) => Promise<void> };
  };
  await functionLibrary.registerModule('season_functions', '/shaders/shared/season_functions.wgsl', [
    'season_foliage_look',
    'season_snow_look',
  ]);
}

/** Une hutte bâtie en plein hiver naît enneigée : le matériau suit la saison dès sa création. */
export function followSeason(resourceManager: ResourceManager, material: Material): void {
  store.materials.add(material);
  material.properties.set('season', [...store.uniform]);
  resourceManager.updateMaterialUniforms(material);
}

export function setSeasonOnMaterials(resourceManager: ResourceManager, look: SeasonLook): void {
  const next = [look.autumn, look.snow, look.spring, 0].map(
    (share) => Math.round(share * FINENESS) / FINENESS
  ) as SeasonUniform;
  if (next.every((share, index) => share === store.uniform[index])) return;
  store.uniform = next;
  for (const material of store.materials) {
    material.properties.set('season', [...next]);
    resourceManager.updateMaterialUniforms(material);
  }
}

export function resetSeasonMaterials(): void {
  store.materials.clear();
  store.uniform = [0, 0, 0, 0];
}

/** Le graphe standard, avec la neige posée sur la couleur avant l’éclairage. */
export function createSnowGraph(source: ShaderGraph): ShaderGraph {
  const albedo = source.connections.find((edge) => edge.toNodeId === 'master' && edge.toSocketId === 'albedo');
  if (!albedo) return source;
  const position = { x: 0, y: 0 };
  return {
    ...source,
    id: `${source.id}Snow`,
    properties: {
      ...source.properties,
      season: { type: 'vec4f', defaultValue: [0, 0, 0, 0], name: 'Season' },
    },
    nodes: [
      ...source.nodes,
      { id: 'season_prop', type: 'Property', position, stage: 'common', data: { propertyName: 'season' }, inputs: [], outputs: [{ id: 'out', name: 'Out', dataType: 'vec4f' }] },
      { id: 'world_pos', type: 'GetWorldPosition', position, stage: 'fragment', inputs: [], outputs: [{ id: 'pos', name: 'Pos', dataType: 'vec3f' }] },
      { id: 'world_normal', type: 'GetWorldNormal', position, stage: 'fragment', inputs: [], outputs: [{ id: 'norm', name: 'Norm', dataType: 'vec3f' }] },
      {
        id: 'season_fn',
        type: 'CustomFunction',
        position,
        stage: 'fragment',
        data: { functionName: 'season_snow_look' },
        inputs: [
          { id: 'color', name: 'Color', dataType: 'vec4f' },
          { id: 'pos', name: 'Pos', dataType: 'vec3f' },
          { id: 'normal', name: 'Normal', dataType: 'vec3f' },
          { id: 'season', name: 'Season', dataType: 'vec4f' },
        ],
        outputs: [{ id: 'out', name: 'Out', dataType: 'vec4f' }],
      },
    ],
    connections: [
      ...source.connections.filter((edge) => edge !== albedo),
      { ...albedo, toNodeId: 'season_fn', toSocketId: 'color' },
      { fromNodeId: 'world_pos', fromSocketId: 'pos', toNodeId: 'season_fn', toSocketId: 'pos' },
      { fromNodeId: 'world_normal', fromSocketId: 'norm', toNodeId: 'season_fn', toSocketId: 'normal' },
      { fromNodeId: 'season_prop', fromSocketId: 'out', toNodeId: 'season_fn', toSocketId: 'season' },
      { fromNodeId: 'season_fn', fromSocketId: 'out', toNodeId: 'master', toSocketId: 'albedo' },
    ],
  };
}
