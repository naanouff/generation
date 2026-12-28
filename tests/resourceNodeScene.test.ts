import {
  HiddenComponent,
  RenderableComponent,
  Scene,
  TransformComponent,
  World,
  type ResourceManager,
} from '@naanouff/w3dts-core';
import { describe, expect, it, vi } from 'vitest';
import { BALANCE } from '../src/game/balance';
import { createColony } from '../src/game/colony';
import { bakeValley } from '../src/mocup/blockout/valleyHeight';
import {
  createDynamicStructures,
  syncDynamicStructures,
} from '../src/mocup/scene/dynamicStructures';
import { spawnResourceNodes, syncResourceNodes } from '../src/mocup/scene/resourceNodeScene';

const loadGate = vi.hoisted(() => {
  let release: () => void = () => undefined;
  let pending = Promise.resolve();
  return {
    hold() {
      pending = new Promise<void>((resolve) => {
        release = resolve;
      });
    },
    release() {
      release();
    },
    wait() {
      return pending;
    },
  };
});

vi.mock('../src/mocup/blockout/propModels', async () => {
  const actual = await vi.importActual<typeof import('../src/mocup/blockout/propModels')>(
    '../src/mocup/blockout/propModels'
  );
  return {
    ...actual,
    async loadUploadedProp() {
      await loadGate.wait();
      return {
        parsed: { min: [0, 0, 0], max: [1, 1, 1] },
        mesh: {},
        material: { name: 'prop', properties: new Map() },
      };
    },
  };
});

vi.mock('../src/mocup/blockout/hutGlb', async () => {
  const actual = await vi.importActual<typeof import('../src/mocup/blockout/hutGlb')>(
    '../src/mocup/blockout/hutGlb'
  );
  return {
    ...actual,
    parseHutGlb() {
      return {
        vertices: new Float32Array(),
        indices: new Uint32Array(),
        min: [0, 0, 0],
        max: [1, 1, 1],
        textureImage: { bytes: new Uint8Array(), mimeType: 'image/png' },
        doubleSided: false,
      };
    },
    parsePropGlb() {
      return {
        vertices: new Float32Array(),
        indices: new Uint32Array(),
        min: [0, 0, 0],
        max: [1, 1, 1],
        textureImage: { bytes: new Uint8Array(), mimeType: 'image/png' },
        doubleSided: false,
      };
    },
  };
});

vi.mock('../src/mocup/blockout/modelPrefetch', async () => {
  const actual = await vi.importActual<typeof import('../src/mocup/blockout/modelPrefetch')>(
    '../src/mocup/blockout/modelPrefetch'
  );
  return {
    ...actual,
    async fetchModelBuffer() {
      await loadGate.wait();
      return new ArrayBuffer(0);
    },
  };
});

vi.mock('../src/mocup/blockout/uploadGlbTexture', () => ({
  async uploadGlbTexture() {
    return {};
  },
}));

vi.mock('../src/mocup/blockout/materials', async () => {
  const actual = await vi.importActual<typeof import('../src/mocup/blockout/materials')>(
    '../src/mocup/blockout/materials'
  );
  return {
    ...actual,
    hutMaterial() {
      return { name: 'hut', properties: new Map() };
    },
  };
});

describe('resource node scene sync', () => {
  it('spawns only one SceneNode per resource instance when concurrent syncs overlap a pending load', async () => {
    const runtime = sceneRuntime();
    const colony = createColony(1);
    const handle = await spawnResourceNodes(
      runtime.scene,
      runtime.world,
      runtime.resourceManager,
      runtime.device,
      runtime.field
    );
    const spawned = renderableCount(runtime.world);

    loadGate.hold();
    const winter = { ...colony, day: BALANCE.lateSummerDays + BALANCE.autumnDays + 1 };
    const first = syncResourceNodes(
      handle,
      runtime.scene,
      runtime.world,
      runtime.resourceManager,
      runtime.device,
      runtime.field,
      winter
    );
    const second = syncResourceNodes(
      handle,
      runtime.scene,
      runtime.world,
      runtime.resourceManager,
      runtime.device,
      runtime.field,
      winter
    );
    await Promise.resolve();
    loadGate.release();
    await Promise.all([first, second]);

    const swapped = colony.resourceNodes.filter(
      (node) => node.kind === 'broadleaf_tree' || node.kind === 'berry_bush'
    ).length;
    expect(handle.nodes.size).toBe(colony.resourceNodes.length);
    expect(renderableCount(runtime.world)).toBe(spawned + swapped);
  });

  it('hides out-of-season mushrooms with RenderableComponent.visible false and skips their shadows', async () => {
    const runtime = sceneRuntime();
    const colony = createColony(1);
    const handle = await spawnResourceNodes(
      runtime.scene,
      runtime.world,
      runtime.resourceManager,
      runtime.device,
      runtime.field
    );
    await syncResourceNodes(
      handle,
      runtime.scene,
      runtime.world,
      runtime.resourceManager,
      runtime.device,
      runtime.field,
      colony
    );

    const mushroom = colony.resourceNodes.find((node) => node.kind === 'mushroom_patch');
    const carrot = colony.resourceNodes.find((node) => node.kind === 'wild_carrot');
    expect(mushroom).toBeDefined();
    expect(carrot).toBeDefined();

    const mushroomView = runtime.world.getComponent(
      handle.nodes.get(mushroom!.id)!.node.entityId,
      RenderableComponent
    );
    const carrotView = runtime.world.getComponent(
      handle.nodes.get(carrot!.id)!.node.entityId,
      RenderableComponent
    );

    expect(mushroomView?.visible).toBe(false);
    expect(mushroomView?.castShadow).toBe(false);
    expect(worldHasHidden(runtime.world, handle.nodes.get(mushroom!.id)!.node.entityId)).toBe(true);
    expect(carrotView?.visible).toBe(true);
    expect(carrotView?.castShadow).toBe(false);
    expect(worldHasHidden(runtime.world, handle.nodes.get(carrot!.id)!.node.entityId)).toBe(false);
  });

  it('keeps the solid extra hut hidden while the construction site is a ghost and shows it once standing', async () => {
    const runtime = sceneRuntime();
    const colony = createColony(1);
    const handle = createDynamicStructures();
    const withSite = {
      ...colony,
      structures: [
        ...colony.structures,
        {
          id: 'hut:2',
          kind: 'hut',
          position: { x: 6, z: 6 },
          yaw: 0,
          state: 'site' as const,
          buildPoints: 1,
        },
      ],
    };

    await syncDynamicStructures(
      handle,
      runtime.scene,
      runtime.world,
      runtime.resourceManager,
      runtime.device,
      runtime.field,
      withSite
    );

    const duringSite = handle.nodes.get('hut:2');
    expect(duringSite).toBeDefined();
    const siteView = runtime.world.getComponent(duringSite!.node.entityId, RenderableComponent);
    const siteScale = runtime.world.getComponent(duringSite!.node.entityId, TransformComponent)?.scale[0];
    expect(siteView?.visible).toBe(false);
    expect(worldHasHidden(runtime.world, duringSite!.node.entityId)).toBe(true);
    expect(siteScale).toBe(0);

    await syncDynamicStructures(
      handle,
      runtime.scene,
      runtime.world,
      runtime.resourceManager,
      runtime.device,
      runtime.field,
      {
        ...withSite,
        structures: withSite.structures.map((structure) =>
          structure.id === 'hut:2'
            ? { ...structure, state: 'standing' as const, buildPoints: undefined }
            : structure
        ),
      }
    );

    const hut = handle.nodes.get('hut:2');
    expect(hut).toBeDefined();
    const standing = runtime.world.getComponent(hut!.node.entityId, RenderableComponent);
    const standingScale = runtime.world.getComponent(hut!.node.entityId, TransformComponent)?.scale[0];
    expect(standing?.visible).toBe(true);
    expect(worldHasHidden(runtime.world, hut!.node.entityId)).toBe(false);
    expect(standingScale).toBeCloseTo(hut!.scale);
  });

  it('spawns only one SceneNode per extra structure when concurrent syncs overlap a pending load', async () => {
    const runtime = sceneRuntime();
    const colony = createColony(1);
    const handle = createDynamicStructures();
    const withWarehouse = {
      ...colony,
      structures: [
        ...colony.structures,
        {
          id: 'warehouse:test',
          kind: 'warehouse',
          position: { x: 6, z: 6 },
          yaw: 0,
          state: 'site' as const,
          buildPoints: 1,
        },
      ],
    };

    loadGate.hold();
    const first = syncDynamicStructures(
      handle,
      runtime.scene,
      runtime.world,
      runtime.resourceManager,
      runtime.device,
      runtime.field,
      withWarehouse
    );
    const second = syncDynamicStructures(
      handle,
      runtime.scene,
      runtime.world,
      runtime.resourceManager,
      runtime.device,
      runtime.field,
      withWarehouse
    );
    await Promise.resolve();
    loadGate.release();
    await Promise.all([first, second]);

    expect(handle.nodes.size).toBe(1);
    expect(renderableCount(runtime.world)).toBe(1);
  });
});

function sceneRuntime() {
  const world = new World();
  const scene = new Scene(world);
  return {
    world,
    scene,
    field: bakeValley(),
    device: {} as GPUDevice,
    resourceManager: { uploadMesh() {} } as unknown as ResourceManager,
  };
}

function renderableCount(world: World): number {
  return [...world.query<[RenderableComponent]>([RenderableComponent]).iter()].length;
}

function worldHasHidden(world: World, entityId: number): boolean {
  return world.hasComponent(entityId, HiddenComponent);
}
