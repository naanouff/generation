import {
  HiddenComponent,
  Mesh,
  RenderableComponent,
  Scene,
  SceneNode,
  TransformComponent,
  World,
  type Material,
  type ResourceManager,
  type ShaderGraph,
} from '@naanouff/w3dts-core';
import { describe, expect, it, vi } from 'vitest';
import valleyFoliageGraph from '../public/shader-graphs/ValleyFoliagePBR.json';
import { createColony, JOBS } from '../src/game/colony';
import {
  resetMaterialCache,
  setUnlitGraph,
  setValleyFoliageGraph,
} from '../src/mocup/blockout/materials';
import { bakeValley } from '../src/mocup/blockout/valleyHeight';
import { spawnResourceNodes, syncResourceNodes } from '../src/mocup/scene/resourceNodeScene';
import {
  setOutlineProxyVisible,
  spawnSelectionOutlines,
  syncSelectionOutlines,
} from '../src/mocup/scene/selectionOutline';

vi.mock('../src/mocup/blockout/propModels', async () => {
  const actual = await vi.importActual<typeof import('../src/mocup/blockout/propModels')>(
    '../src/mocup/blockout/propModels'
  );
  return {
    ...actual,
    async loadUploadedProp(
      _rm: ResourceManager,
      _device: GPUDevice,
      model: { id: string; url: string }
    ) {
      return {
        parsed: { min: [-0.5, -0.5, -0.5], max: [0.5, 0.5, 0.5] },
        mesh: { name: model.id } as unknown as Mesh,
        material: { name: model.id, properties: new Map() } as unknown as Material,
      };
    },
  };
});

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

  it('highlights and selects collectable resource nodes on their 3D mesh with only two reusable proxies and swaps on depletion', async () => {
    resetMaterialCache();
    setUnlitGraph({ id: 'Unlit', nodes: [], connections: [] } as unknown as ShaderGraph);
    setValleyFoliageGraph(valleyFoliageGraph as unknown as ShaderGraph);

    const world = new World();
    const scene = new Scene(world);
    const field = bakeValley();
    const resourceManager = {
      uploadMesh() {},
      uploadMaterial() {},
      updateMaterialUniforms() {},
    } as unknown as ResourceManager;
    const device = {
      createBuffer: () => ({ destroy() {} }),
      queue: { writeBuffer() {} },
    } as unknown as GPUDevice;

    const resourceNodes = await spawnResourceNodes(scene, world, resourceManager, device, field);
    const dummy = (name: string) =>
      new SceneNode(name, world, {} as Mesh, { name, properties: new Map() } as unknown as Material);
    const posts = Object.fromEntries(JOBS.map((job) => [job, dummy(`post-${job}`)])) as Record<
      (typeof JOBS)[number],
      SceneNode
    >;
    const handle = spawnSelectionOutlines({
      scene,
      world,
      resourceManager,
      device,
      field,
      huts: [{ node: dummy('hut-0') }, { node: dummy('hut-1') }, { node: dummy('hut-2') }],
      dryer: dummy('dryer'),
      fire: dummy('fire'),
      ghosts: { hut: dummy('ghost-hut'), dryer: dummy('ghost-dryer'), warehouse: dummy('ghost-warehouse') },
      posts,
      inhabitants: [],
      resourceNodes,
    });

    const colony = { ...createColony(1), hour: 10 };
    const carrot = colony.resourceNodes.find((node) => node.kind === 'wild_carrot')!;
    const tree = colony.resourceNodes.find((node) => node.kind === 'broadleaf_tree')!;
    expect(handle.proxies.has(carrot.id)).toBe(false);
    expect(handle.nodeHover).toBeDefined();
    expect(handle.nodeSelection).toBeDefined();
    expect(world.hasComponent(handle.nodeHover!.entityId, HiddenComponent)).toBe(true);
    expect(world.hasComponent(handle.nodeSelection!.entityId, HiddenComponent)).toBe(true);

    syncSelectionOutlines(
      world,
      handle,
      colony,
      [],
      { kind: 'node', id: carrot.id },
      { kind: 'node', id: tree.id }
    );

    const selectionRenderable = world.getComponent(handle.nodeSelection!.entityId, RenderableComponent);
    const selectionTransform = world.getComponent(handle.nodeSelection!.entityId, TransformComponent);
    const hoverRenderable = world.getComponent(handle.nodeHover!.entityId, RenderableComponent);

    expect(selectionRenderable?.visible).toBe(true);
    expect(world.hasComponent(handle.nodeSelection!.entityId, HiddenComponent)).toBe(false);
    expect((selectionRenderable?.mesh as unknown as { name: string }).name).toBe('r8-v11');
    expect(selectionRenderable?.material.properties.get('tag')).toBe('selection');
    expect(selectionTransform?.position[0]).toBeCloseTo(carrot.position.x);
    expect(selectionTransform?.position[2]).toBeCloseTo(carrot.position.z);

    expect(hoverRenderable?.visible).toBe(true);
    expect((hoverRenderable?.mesh as unknown as { name: string }).name).toBe('r8-v1');
    expect(hoverRenderable?.material.properties.get('tag')).toBe('hover');
    expect(hoverRenderable?.material.shaderGraph?.id).toBe('ValleyFoliageMask');

    const bush = colony.resourceNodes.find((node) => node.kind === 'berry_bush')!;
    const depleted = {
      ...colony,
      resourceNodes: colony.resourceNodes.map((node) =>
        node.id === bush.id ? { ...node, remaining: 0 } : node
      ),
    };
    await syncResourceNodes(resourceNodes, scene, world, resourceManager, device, field, depleted);
    syncSelectionOutlines(world, handle, depleted, [], { kind: 'node', id: bush.id }, null);

    expect(
      (world.getComponent(handle.nodeSelection!.entityId, RenderableComponent)?.mesh as unknown as { name: string })
        .name
    ).toBe('r8-v2');
    expect(world.getComponent(handle.nodeHover!.entityId, RenderableComponent)?.visible).toBe(false);
    expect(world.hasComponent(handle.nodeHover!.entityId, HiddenComponent)).toBe(true);

    syncSelectionOutlines(world, handle, depleted, [], null, null);
    expect(world.getComponent(handle.nodeSelection!.entityId, RenderableComponent)?.visible).toBe(false);
    expect(world.hasComponent(handle.nodeSelection!.entityId, HiddenComponent)).toBe(true);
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
