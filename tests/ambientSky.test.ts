import { SkyEnvironmentComponent, World } from '@naanouff/w3dts-core';
import { describe, expect, it } from 'vitest';
import { AMBIENT_SKY, applyAmbientSky } from '../src/mocup/scene/valleyEnvironment';

function skies(world: World): { timeOfDay: number; sunBloom: number }[] {
  const found = [];
  for (const [, [sky]] of world.query<[SkyEnvironmentComponent]>([SkyEnvironmentComponent]).iter()) {
    found.push({ timeOfDay: sky.timeOfDay, sunBloom: sky.sunBloom });
  }
  return found;
}

describe('ambient sky', () => {
  const expected = [{ timeOfDay: AMBIENT_SKY.timeOfDay, sunBloom: AMBIENT_SKY.sunBloom }];

  it('takes over the sky the engine already put in the scene', () => {
    const world = new World();
    world.addComponent(world.createEntity(), new SkyEnvironmentComponent({ timeOfDay: 23 }));
    applyAmbientSky(world);
    expect(skies(world)).toEqual(expected);
  });

  it('adds the sky when the scene has none', () => {
    const world = new World();
    applyAmbientSky(world);
    expect(skies(world)).toEqual(expected);
  });
});
