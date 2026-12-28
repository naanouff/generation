import {
  HiddenComponent,
  RenderableComponent,
  SceneNode,
  World,
  migrateLegacyRenderableHidden,
  type Material,
  type Mesh,
} from '@naanouff/w3dts-core';
import { describe, expect, it } from 'vitest';
import { applyMeshVisibility } from '../src/mocup/blockout/meshVisibility';

describe('mesh visibility', () => {
  it('clears HiddenComponent when a previously hidden mesh is shown again', () => {
    const world = new World();
    const node = meshNode(world, 'hut:2');

    applyMeshVisibility(world, node, false);
    migrateLegacyRenderableHidden(world, node.entityId);
    expect(world.hasComponent(node.entityId, HiddenComponent)).toBe(true);
    expect(world.getComponent(node.entityId, RenderableComponent)?.visible).toBe(false);

    applyMeshVisibility(world, node, true, true);

    expect(world.hasComponent(node.entityId, HiddenComponent)).toBe(false);
    expect(world.getComponent(node.entityId, RenderableComponent)?.visible).toBe(true);
    expect(world.getComponent(node.entityId, RenderableComponent)?.castShadow).toBe(true);
  });
});

function meshNode(world: World, name: string): SceneNode {
  return new SceneNode(
    name,
    world,
    {} as Mesh,
    { name, properties: new Map() } as unknown as Material
  );
}
