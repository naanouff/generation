import { HierarchyComponent, Scene, World } from '@naanouff/w3dts-core';
import { describe, expect, it } from 'vitest';
import { attachEntityToScene } from '../src/mocup/blockout/spawn';

describe('scene attachment', () => {
  it('registers a light entity as a scene child so its world transform can follow the sun', () => {
    const world = new World();
    const scene = new Scene(world);
    const entity = world.createEntity();

    attachEntityToScene(scene, world, entity);

    const parent = world.getComponent(scene.entityId, HierarchyComponent);
    const child = world.getComponent(entity, HierarchyComponent);
    expect(child?.parent).toBe(scene.entityId);
    expect(parent?.children).toContain(entity);
  });
});
