import { World, type Material } from '@naanouff/w3dts-core';
import { describe, expect, it } from 'vitest';
import { PLAIN_AVATAR } from '../../src/avatar/traits';
import { AvatarComponent, wearAvatar } from '../../src/mocup/blockout/avatarBody';
import { characterSize } from '../../src/mocup/blockout/inhabitantModels';
import type { InhabitantBody } from '../../src/mocup/layout';

function sizes(bodies: InhabitantBody[]): number[] {
  return bodies.flatMap((body) =>
    [-1, 0, 1].map((stature) => {
      const world = new World();
      const entity = world.createEntity();
      const material = { properties: new Map() } as unknown as Material;
      world.addComponent(entity, new AvatarComponent(material, { updateMaterialUniforms: () => undefined }));
      wearAvatar(world, entity, { ...PLAIN_AVATAR, stature });
      return characterSize(world, entity, body);
    })
  );
}

describe('the size of a person', () => {
  it('keeps the tallest child under the shortest adolescent, and the tallest adolescent under the shortest adult', () => {
    const children = sizes(['corps-h-enfant', 'corps-f-enfant']);
    const adolescents = sizes(['corps-h-adolescent', 'corps-f-adolescente']);
    const adults = sizes(['corps-h-adulte', 'corps-f-adulte', 'corps-h-ancien', 'corps-f-ancienne']);
    expect(Math.max(...children)).toBeLessThan(Math.min(...adolescents));
    expect(Math.max(...adolescents)).toBeLessThan(Math.min(...adults));
  });
});
