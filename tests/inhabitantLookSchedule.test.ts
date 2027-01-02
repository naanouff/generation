import { ENGINE_SYSTEMS, GltfAnimationPlayerComponent, Scheduler, World } from '@naanouff/w3dts-core';
import { describe, expect, it } from 'vitest';
import { installInhabitantLook } from '../src/mocup/blockout/inhabitantLook';
import { PoseMixer } from '../src/mocup/blockout/poseMixer';

describe('inhabitant look in the engine schedule', () => {
  it('stops the animation in pause and speeds it up with the game', () => {
    const deltas: number[] = [];
    let paused = false;
    const scheduler = new Scheduler();
    scheduler.addSystem((_world, deltaTime) => void deltas.push(deltaTime), { name: ENGINE_SYSTEMS.animation });
    installInhabitantLook(scheduler, () => paused, () => 4);

    scheduler.run(new World(), 0.5, 0);
    paused = true;
    scheduler.run(new World(), 0.5, 0);

    expect(deltas).toEqual([2]);
  });

  it('gives a body its first pose even in pause, once, without moving time', () => {
    const deltas: number[] = [];
    const clip = { name: 'Idle', samplers: [], channels: [] };
    const mixer = new PoseMixer([clip]);
    const player = new GltfAnimationPlayerComponent([clip]);
    player.source = mixer;
    const world = new World();
    world.addComponent(world.createEntity(), player);
    const scheduler = new Scheduler();
    scheduler.addSystem((_world, deltaTime) => {
      deltas.push(deltaTime);
      mixer.apply({ setTranslation: () => undefined, setRotation: () => undefined } as never);
    }, { name: ENGINE_SYSTEMS.animation });
    installInhabitantLook(scheduler, () => true, () => 4);

    scheduler.run(world, 0.5, 0);
    expect(deltas).toEqual([]);
    mixer.setPose({ poseId: 0, transition: 0, layers: [{ clip: 'Idle', weight: 1 }], rate: 1, strideRate: 0 });
    scheduler.run(world, 0.5, 0);
    scheduler.run(world, 0.5, 0);
    expect(deltas).toEqual([0]);
  });
});
