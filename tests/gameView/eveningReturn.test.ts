import { GltfAnimationPlayerComponent, TransformComponent, World, type Engine } from '@naanouff/w3dts-core';
import { describe, expect, it } from 'vitest';
import { GAME_DAY_SECONDS } from '../../src/game/clock';
import { createGame } from '../../src/game/step';
import type { Colony } from '../../src/game/colony';
import { applyValleyPresentation, type ValleyPresentationHandles } from '../../src/gameView/applyValleyPresentation';
import { colonyView } from '../../src/gameView/colonyView';
import { bakeValley, sampleValleyHeight } from '../../src/mocup/blockout/valleyHeight';
import { nearestCampNavPoint } from '../../src/mocup/blockout/valleyNavMesh';
import {
  attachInhabitantAgents,
  createValleyNavRuntime,
  createValleyNavSystems,
  setValleyInhabitantDrives,
  setValleyPace,
  setValleyWalkSpeed,
  spawnCampNavSurface,
} from '../../src/mocup/navRuntime';

const STEP = 1 / 60;
const HUT = { x: 0.7, z: -7.6 };
const FAR_WORK = { x: 24, z: -16 };
const BESIDE_THE_DOOR = { x: 1.25, z: -4.7 };

describe('evening return', () => {
  for (const speed of [1, 4]) {
    it(`brings a far worker inside the hut by half past ten at speed ${speed}, through the door`, () => {
      const evening = walkHome(speed);
      expect(evening.hiddenAt).toBeLessThan(22.5);
      expect(Math.hypot(evening.x - HUT.x, evening.z - HUT.z)).toBeLessThan(1.6);
      expect(evening.z).toBeGreaterThan(HUT.z);
    });
  }

  it('takes home someone who already stands beside the door, instead of lying down outside', () => {
    expect(walkHome(1, BESIDE_THE_DOOR).hiddenAt).toBeLessThan(20);
  });
});

function walkHome(speed: number, from = FAR_WORK): { hiddenAt: number; x: number; z: number } {
  const field = bakeValley();
  const game = createGame(3);
  const colony = {
    ...game,
    people: game.people.slice(0, 1),
    structures: [
      ...game.structures,
      { id: 'hut:0', kind: 'hut', position: HUT, yaw: 0, state: 'standing' },
    ],
  } as Colony;
  const runtime = createValleyNavRuntime(field);
  const world = new World();
  spawnCampNavSurface(world, field, runtime, colony);
  const start = nearestCampNavPoint(from.x, from.z);
  const walker = world.createEntity();
  const transform = new TransformComponent();
  [transform.position[0], transform.position[1], transform.position[2]] = [start.x, sampleValleyHeight(field, start.x, start.z), start.z];
  world.addComponent(walker, transform);
  world.addComponent(walker, new GltfAnimationPlayerComponent([]));
  attachInhabitantAgents(world, [walker]);
  const systems = createValleyNavSystems(runtime, null as unknown as Engine);
  setValleyPace(runtime, speed);

  const handles: ValleyPresentationHandles = {
    world,
    field,
    inhabitantEntities: [walker],
    ghost: { setSites: () => {}, setDraft: () => {} },
    indoor: new Map(),
  };
  for (let hour = 19; hour < 31; hour += (STEP * speed * 24) / GAME_DAY_SECONDS) {
    const { drives, visible } = applyValleyPresentation(handles, colonyView({ ...colony, hour: hour % 24 }));
    if (!visible[0]) return { hiddenAt: hour, x: transform.position[0]!, z: transform.position[2]! };
    setValleyInhabitantDrives(runtime, drives);
    setValleyWalkSpeed(world, speed, false, runtime);
    for (const system of systems) system(world, STEP, 0);
  }
  return { hiddenAt: Infinity, x: transform.position[0]!, z: transform.position[2]! };
}
