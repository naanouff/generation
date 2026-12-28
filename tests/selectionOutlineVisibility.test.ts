import {
  HiddenComponent,
  RenderableComponent,
  Scene,
  SceneNode,
  World,
  type Material,
  type Mesh,
  type ResourceManager,
  type ShaderGraph,
} from '@naanouff/w3dts-core';
import { describe, expect, it } from 'vitest';
import { createColony } from '../src/game/colony';
import { JOBS } from '../src/game/colony';
import { createValleyResourceNodes } from '../src/game/model/valleyNodesPreset';
import { setUnlitGraph } from '../src/mocup/blockout/materials';
import { bakeValley } from '../src/mocup/blockout/valleyHeight';
import {
  setOutlineProxyVisible,
  spawnSelectionOutlines,
  syncSelectionOutlines,
} from '../src/mocup/scene/selectionOutline';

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

  it('leaves world.generation unchanged when called repeatedly with the same selected and hovered targets', () => {
    const world = new World();
    const fire = outlinePair(world, 'fire');
    const handle = {
      proxies: new Map([['fire', fire]]),
      activeSelectionKey: null as string | null,
      activeHoverKey: null as string | null,
    };
    const colony = { ...createColony(1), hour: 10 };
    const selected = { kind: 'fire' } as const;

    syncSelectionOutlines(world, handle, colony, [], selected, null);
    const generation = world.generation;
    syncSelectionOutlines(world, handle, colony, [], selected, null);
    syncSelectionOutlines(world, handle, colony, [], selected, null);

    expect(world.generation).toBe(generation);
  });

  it('shares a single disc mesh across resource-node outline proxies', () => {
    setUnlitGraph({ id: 'Unlit', nodes: [], connections: [] } as unknown as ShaderGraph);
    const world = new World();
    const scene = new Scene(world);
    const dummy = (name: string) =>
      new SceneNode(name, world, {} as Mesh, { name, properties: new Map() } as unknown as Material);
    const posts = Object.fromEntries(JOBS.map((job) => [job, dummy(`post-${job}`)])) as Record<
      (typeof JOBS)[number],
      SceneNode
    >;
    const handle = spawnSelectionOutlines({
      scene,
      world,
      resourceManager: {
        uploadMesh() {},
        uploadMaterial() {},
      } as unknown as ResourceManager,
      device: {} as GPUDevice,
      field: bakeValley(),
      huts: [{ node: dummy('hut-0') }, { node: dummy('hut-1') }, { node: dummy('hut-2') }],
      dryer: dummy('dryer'),
      fire: dummy('fire'),
      ghosts: { hut: dummy('ghost-hut'), dryer: dummy('ghost-dryer'), warehouse: dummy('ghost-warehouse') },
      posts,
      inhabitants: [],
    });

    const nodes = createValleyResourceNodes();
    const first = handle.proxies.get(nodes[0]!.id);
    const second = handle.proxies.get(nodes[1]!.id);
    expect(first).toBeDefined();
    expect(second).toBeDefined();
    const firstMesh = world.getComponent(first!.hover.entityId, RenderableComponent)?.mesh;
    const secondMesh = world.getComponent(second!.hover.entityId, RenderableComponent)?.mesh;
    expect(firstMesh).toBe(secondMesh);
  });
});

function outlinePair(world: World, key: string) {
  return {
    hover: new SceneNode(
      `Hover-${key}`,
      world,
      {} as Mesh,
      { name: `Hover-${key}`, properties: new Map() } as unknown as Material
    ),
    selection: new SceneNode(
      `Select-${key}`,
      world,
      {} as Mesh,
      { name: `Select-${key}`, properties: new Map() } as unknown as Material
    ),
  };
}
