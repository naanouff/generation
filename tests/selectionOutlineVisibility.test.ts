import {
  HiddenComponent,
  RenderableComponent,
  SceneNode,
  World,
  type Material,
  type Mesh,
} from '@naanouff/w3dts-core';
import { describe, expect, it } from 'vitest';
import { setOutlineProxyVisible } from '../src/mocup/scene/selectionOutline';

describe('selection outline proxy visibility', () => {
  it('clears HiddenComponent when a previously hidden proxy is shown again', () => {
    const world = new World();
    const node = new SceneNode(
      'Select-hut:0',
      world,
      {} as Mesh,
      { name: 'Select-hut:0', properties: new Map() } as unknown as Material
    );
    const renderable = world.getComponent(node.entityId, RenderableComponent);
    expect(renderable).toBeDefined();

    setOutlineProxyVisible(world, node, false);
    world.addComponent(node.entityId, new HiddenComponent());
    expect(renderable?.visible).toBe(false);

    setOutlineProxyVisible(world, node, true);

    expect(renderable?.visible).toBe(true);
    expect(world.hasComponent(node.entityId, HiddenComponent)).toBe(false);
  });
});
