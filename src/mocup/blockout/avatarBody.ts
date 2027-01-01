import type { Material, ResourceManager, ShaderGraph, World } from '@naanouff/w3dts-core';
import { eyeTint, hairTint, skinTint, statureScale, type Tint } from '../../avatar/avatar';
import { PLAIN_AVATAR, type Avatar } from '../../avatar/traits';

/** L’avatar que porte un corps. Changer de personne ne demande ni maillage ni texture de plus. */
export class AvatarComponent {
  public static readonly componentName = 'AvatarComponent';

  public avatar: Avatar = PLAIN_AVATAR;

  public constructor(
    public readonly material: Material,
    public readonly resourceManager: Pick<ResourceManager, 'updateMaterialUniforms'>,
    /** Ce que portent ses tenues, chacune avec son matériau. */
    public readonly cloths: readonly Material[] = [],
    /** Ses cheveux et sa barbe, quand ils ne sont pas dans son modèle. */
    public readonly hair: readonly Material[] = []
  ) {}
}

/** `stubble` : la barbe de trois jours, de 0 à 1. */
export function wearAvatar(world: World, entity: number, avatar: Avatar, stubble = 0): void {
  const held = world.getComponent(entity, AvatarComponent);
  if (!held) return;
  held.avatar = avatar;
  for (const material of [held.material, ...held.hair]) {
    material.properties.set('skinTint', [...skinTint(avatar), 1 - stubble]);
    material.properties.set('hairTint', uniform(hairTint(avatar)));
    material.properties.set('eyeTint', [...eyeTint(avatar)]);
    held.resourceManager.updateMaterialUniforms(material);
  }
}

/** Teinte toutes les tenues d’une personne. Sa peau et ses cheveux ne changent pas. */
export function dyeCloths(world: World, entity: number, tint: Tint): void {
  const held = world.getComponent(entity, AvatarComponent);
  for (const material of held?.cloths ?? []) {
    material.properties.set('baseColor', uniform(tint));
    held!.resourceManager.updateMaterialUniforms(material);
  }
}

/** Ce que la taille de la personne ajoute à l’échelle de son corps. */
export function statureOf(world: World, entity: number): number {
  return statureScale(world.getComponent(entity, AvatarComponent)?.avatar ?? PLAIN_AVATAR);
}

function uniform([r, g, b]: Tint): [number, number, number, number] {
  return [r, g, b, 1];
}

const TINTS = ['skinTint', 'hairTint', 'eyeTint'] as const;

/** Le graphe standard, avec la peau et les cheveux reteintés avant l’éclairage, et les yeux mouillés. */
export function createAvatarGraph(source: ShaderGraph): ShaderGraph {
  const albedo = source.connections.find((edge) => edge.toNodeId === 'master' && edge.toSocketId === 'albedo');
  const roughness = source.connections.find((edge) => edge.toNodeId === 'master' && edge.toSocketId === 'roughness_factor');
  const emission = source.connections.find((edge) => edge.toNodeId === 'master' && edge.toSocketId === 'emission');
  if (!albedo || !roughness || !emission) return source;
  // La couleur des sommets ne teinte pas un personnage : elle dit ce qui brille, et où sont les iris.
  const replaced = new Set(['albedo', 'roughness_factor', 'emission', 'vertex_color']);
  const position = { x: 0, y: 0 };
  return {
    ...source,
    id: `${source.id}Avatar`,
    properties: {
      ...source.properties,
      skinTint: { type: 'vec4f', defaultValue: [1, 1, 1, 1], name: 'Skin Tint' },
      hairTint: { type: 'vec4f', defaultValue: [1, 1, 1, 1], name: 'Hair Tint' },
      eyeTint: { type: 'vec4f', defaultValue: [0, 0, 0, 0], name: 'Eye Tint' },
    },
    nodes: [
      ...source.nodes,
      ...TINTS.map((propertyName): ShaderGraph['nodes'][number] => ({
        id: `${propertyName}_prop`,
        type: 'Property',
        position,
        stage: 'common',
        data: { propertyName },
        inputs: [],
        outputs: [{ id: 'out', name: 'Out', dataType: 'vec4f' }],
      })),
      {
        id: 'avatar_fn',
        type: 'CustomFunction',
        position,
        stage: 'fragment',
        data: { functionName: 'avatar_look' },
        inputs: [
          { id: 'color', name: 'Color', dataType: 'vec4f' },
          ...TINTS.map((id) => ({ id, name: id, dataType: 'vec4f' as const })),
          { id: 'surface', name: 'Surface', dataType: 'vec4f' },
        ],
        outputs: [{ id: 'out', name: 'Out', dataType: 'vec4f' }],
      },
      { id: 'avatar_surface', type: 'VertexColor', position, stage: 'fragment', inputs: [], outputs: [{ id: 'color', name: 'Color', dataType: 'vec4f' }] },
      {
        id: 'avatar_rough_fn',
        type: 'CustomFunction',
        position,
        stage: 'fragment',
        data: { functionName: 'avatar_roughness' },
        inputs: [
          { id: 'roughness', name: 'Roughness', dataType: 'f32' },
          { id: 'surface', name: 'Surface', dataType: 'vec4f' },
        ],
        outputs: [{ id: 'out', name: 'Out', dataType: 'f32' }],
      },
      { id: 'avatar_normal', type: 'GetWorldNormal', position, stage: 'fragment', inputs: [], outputs: [{ id: 'out', name: 'Normal', dataType: 'vec3f' }] },
      { id: 'avatar_place', type: 'GetWorldPosition', position, stage: 'fragment', inputs: [], outputs: [{ id: 'out', name: 'Position', dataType: 'vec3f' }] },
      {
        id: 'avatar_glint_fn',
        type: 'CustomFunction',
        position,
        stage: 'fragment',
        data: { functionName: 'avatar_glint' },
        inputs: [
          { id: 'emission', name: 'Emission', dataType: 'vec4f' },
          { id: 'normal', name: 'Normal', dataType: 'vec3f' },
          { id: 'position', name: 'Position', dataType: 'vec3f' },
          { id: 'surface', name: 'Surface', dataType: 'vec4f' },
        ],
        outputs: [{ id: 'out', name: 'Out', dataType: 'vec4f' }],
      },
    ],
    connections: [
      ...source.connections.filter((edge) => edge.toNodeId !== 'master' || !replaced.has(edge.toSocketId)),
      { ...albedo, toNodeId: 'avatar_fn', toSocketId: 'color' },
      ...TINTS.map((name) => ({ fromNodeId: `${name}_prop`, fromSocketId: 'out', toNodeId: 'avatar_fn', toSocketId: name })),
      ...['avatar_fn', 'avatar_rough_fn', 'avatar_glint_fn'].map((toNodeId) => ({ fromNodeId: 'avatar_surface', fromSocketId: 'color', toNodeId, toSocketId: 'surface' })),
      { fromNodeId: 'avatar_fn', fromSocketId: 'out', toNodeId: 'master', toSocketId: 'albedo' },
      { ...roughness, toNodeId: 'avatar_rough_fn', toSocketId: 'roughness' },
      { fromNodeId: 'avatar_rough_fn', fromSocketId: 'out', toNodeId: 'master', toSocketId: 'roughness_factor' },
      { ...emission, toNodeId: 'avatar_glint_fn', toSocketId: 'emission' },
      { fromNodeId: 'avatar_normal', fromSocketId: 'out', toNodeId: 'avatar_glint_fn', toSocketId: 'normal' },
      { fromNodeId: 'avatar_place', fromSocketId: 'out', toNodeId: 'avatar_glint_fn', toSocketId: 'position' },
      { fromNodeId: 'avatar_glint_fn', fromSocketId: 'out', toNodeId: 'master', toSocketId: 'emission' },
    ],
  };
}
