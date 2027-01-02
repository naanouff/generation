import { TransformComponent, World, type ResourceManager } from '@naanouff/w3dts-core';
import { NavAgentComponent } from '@naanouff/w3dts-ai-agents';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createChangeGate } from '../src/changeGate';
import { DEFAULT_MOCKUP_SETTINGS } from '../src/mocup/mockupSettings';
import { createGrassTrampleSystem } from '../src/mocup/navPoseSystem';
import type { ValleyNavRuntime } from '../src/mocup/navRuntime';
import { createValleyEnvironment, setValleyEnvironmentWeather, setValleySkyHour, skyParts, tickValleyEnvironment } from '../src/mocup/scene/valleyEnvironment';

const sent = vi.hoisted(() => vi.fn());
vi.mock('../src/mocup/blockout/materials', async () => ({
  ...(await vi.importActual<typeof import('../src/mocup/blockout/materials')>('../src/mocup/blockout/materials')),
  setValleyGrassTramplers: sent,
}));

describe('change gate', () => {
  beforeEach(() => sent.mockClear());

  it('opens on the first look, on a change, and after someone else touched the scene', () => {
    const gate = createChangeGate();
    const colony = {};
    expect(gate.changed(colony, 1)).toBe(true);
    expect(gate.changed(colony, 1)).toBe(false);
    expect(gate.changed({}, 1)).toBe(true);
    gate.forget();
    expect(gate.changed({}, 1)).toBe(true);
  });

  it('recomputes the sky only when the hour or the weather changes', () => {
    const env = createValleyEnvironment({ ...DEFAULT_MOCKUP_SETTINGS, weather: 'clear' });
    env.gameOwnsClock = true;
    const gate = createChangeGate();
    const frame = (): boolean => {
      tickValleyEnvironment(env, 0.016);
      return gate.changed(...skyParts(env));
    };
    expect(frame()).toBe(true);
    expect(frame()).toBe(false);
    setValleySkyHour(env, 15);
    expect(frame()).toBe(true);
    expect(frame()).toBe(false);
    setValleyEnvironmentWeather(env, 'rain');
    expect(frame()).toBe(true);
    // Le temps tourne encore : chaque image montre un ciel un peu différent.
    expect(frame()).toBe(true);
  });

  it('uploads the trampled grass only when someone moved', () => {
    const world = new World();
    const entity = world.createEntity();
    const transform = new TransformComponent();
    world.addComponent(entity, transform);
    world.addComponent(entity, new NavAgentComponent('camp', 1, 0.1));
    const runtime = { drives: new Map(), wildlife: [], cameraPlace: { x: 0, z: 0 } } as unknown as ValleyNavRuntime;
    const system = createGrassTrampleSystem(runtime, {} as ResourceManager);
    system(world, 0.016, 0);
    system(world, 0.016, 0);
    expect(sent).toHaveBeenCalledTimes(1);
    transform.position[0] = 2;
    system(world, 0.016, 0);
    expect(sent).toHaveBeenCalledTimes(2);
  });
});
