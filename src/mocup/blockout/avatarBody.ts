import type { Material, ResourceManager, ShaderGraph, World } from '@naanouff/w3dts-core';
import { hairTint, skinTint, statureScale, type Tint } from '../../avatar/avatar';
import { PLAIN_AVATAR, type Avatar } from '../../avatar/traits';

/** L’avatar que porte un corps. Changer de personne ne demande ni maillage ni texture de plus. */
export class AvatarComponent {
  public static readonly componentName = 'AvatarComponent';

  public avatar: Avatar = PLAIN_AVATAR;

  public constructor(
    public readonly material: Material,
    public readonly resourceManager: Pick<ResourceManager, 'updateMaterialUniforms'>
  ) {}
}

export function wearAvatar(world: World, entity: number, avatar: Avatar): void {
  const held = world.getComponent(entity, AvatarComponent);
  if (!held) return;
  held.avatar = avatar;
  held.material.properties.set('skinTint', uniform(skinTint(avatar)));
  held.material.properties.set('hairTint', uniform(hairTint(avatar)));
  held.resourceManager.updateMaterialUniforms(held.material);
}

/** Ce que la taille de la personne ajoute à l’échelle de son corps. */
export function statureOf(world: World, entity: number): number {
  return statureScale(world.getComponent(entity, AvatarComponent)?.avatar ?? PLAIN_AVATAR);
}

function uniform([r, g, b]: Tint): [number, number, number, number] {
  return [r, g, b, 1];
}

const TINTS = ['skinTint', 'hairTint'] as const;

/** Le graphe standard, avec la peau et les cheveux reteintés avant l’éclairage. */
export function createAvatarGraph(source: ShaderGraph): ShaderGraph {
  const albedo = source.connections.find((edge) => edge.toNodeId === 'master' && edge.toSocketId === 'albedo');
  if (!albedo) return source;
  const position = { x: 0, y: 0 };
  return {
    ...source,
    id: `${source.id}Avatar`,
    properties: {
      ...source.properties,
      skinTint: { type: 'vec4f', defaultValue: [1, 1, 1, 1], name: 'Skin Tint' },
      hairTint: { type: 'vec4f', defaultValue: [1, 1, 1, 1], name: 'Hair Tint' },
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
        ],
        outputs: [{ id: 'out', name: 'Out', dataType: 'vec4f' }],
      },
    ],
    connections: [
      ...source.connections.filter((edge) => edge !== albedo),
      { ...albedo, toNodeId: 'avatar_fn', toSocketId: 'color' },
      ...TINTS.map((name) => ({ fromNodeId: `${name}_prop`, fromSocketId: 'out', toNodeId: 'avatar_fn', toSocketId: name })),
      { fromNodeId: 'avatar_fn', fromSocketId: 'out', toNodeId: 'master', toSocketId: 'albedo' },
    ],
  };
}
