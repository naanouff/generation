import { ENGINE_SYSTEMS, Scheduler, World } from '@naanouff/w3dts-core';
import { describe, expect, it } from 'vitest';
import { installInhabitantLook } from '../src/mocup/blockout/inhabitantLook';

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
});
