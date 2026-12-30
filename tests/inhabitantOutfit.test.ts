import { SkinnedMeshComponent, World } from '@naanouff/w3dts-core';
import { describe, expect, it } from 'vitest';
import { InhabitantOutfitComponent, wearOutfit } from '../src/mocup/blockout/inhabitantOutfit';

describe('hide outfit', () => {
  it('follows the bones only while someone wears it', () => {
    const world = new World();
    const body = world.createEntity();
    const outfit = world.createEntity();
    const skin = Object.assign(Object.create(SkinnedMeshComponent.prototype) as SkinnedMeshComponent, {
      jointEntities: [4, 5, 6],
      jointCount: 3,
    });
    world.addComponent(outfit, skin);
    world.addComponent(body, new InhabitantOutfitComponent(outfit));

    wearOutfit(world, body, false);
    expect(skin.jointCount).toBe(0);
    wearOutfit(world, body, true);
    expect(skin.jointCount).toBe(3);
  });
});
