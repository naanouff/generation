import { createValleyResourceNodes } from '../src/game/model/valleyNodesPreset';
import {
  HiddenComponent,
  InstancedMeshComponent,
  RenderableComponent,
  Scene,
  TransformComponent,
  World,
  type ResourceManager,
} from '@naanouff/w3dts-core';
import { describe, expect, it, vi } from 'vitest';
import { BALANCE } from '../src/game/balance';
import { createColony } from '../src/game/colony';
import { addStock } from '../src/game/colonyState';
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

  it('does not rebuild the resource nodes when the colony keeps the same nodes', async () => {
    const { scene, world, resourceManager, device, field } = sceneRuntime();
    const handle = await spawnResourceNodes(scene, world, resourceManager, device, field);
    const colony = createColony(1);
    const read = vi.spyOn(colony.resourceNodes as unknown as { [Symbol.iterator]: () => Iterator<unknown> }, Symbol.iterator);
    await syncResourceNodes(handle, scene, world, resourceManager, device, field, colony);
    expect(read).toHaveBeenCalledTimes(1);
    await syncResourceNodes(handle, scene, world, resourceManager, device, field, { ...colony, hour: colony.hour + 0.5 });
    expect(read).toHaveBeenCalledTimes(1);
    await syncResourceNodes(handle, scene, world, resourceManager, device, field, { ...colony, day: 300 });
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('shows a structure built while an earlier sync was still loading', async () => {
    const { scene, world, resourceManager, device, field } = sceneRuntime();
    const handle = createDynamicStructures();
    const base = createColony(1);
    const hut = (id: string, x: number) => ({ id, kind: 'hut', position: { x, z: 6 }, yaw: 0, state: 'standing' as const });
    const before = { ...base, structures: [hut('hut:8', 6)] };
    const after = { ...base, structures: [hut('hut:8', 6), hut('hut:9', -6)] };

    loadGate.hold();
    const early = syncDynamicStructures(handle, scene, world, resourceManager, device, field, before);
    const late = syncDynamicStructures(handle, scene, world, resourceManager, device, field, after);
    loadGate.release();
    await Promise.all([early, late]);

    for (const id of ['hut:8', 'hut:9']) {
      const entry = handle.nodes.get(id)!;
      expect(world.getComponent(entry.node.entityId, RenderableComponent)?.visible).toBe(true);
    }
    expect(handle.shown).toBe(after.structures);
  });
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

const countOf = (kind: string) => createValleyResourceNodes().filter((node) => node.kind === kind).length;

describe('resource node scene sync', () => {
  it('renders collectable resource nodes through InstancedMeshComponent batches with zero per-node RenderableComponents', async () => {
    const runtime = sceneRuntime();
    const colony = createColony(1);
    const handle = await spawnResourceNodes(
      runtime.scene,
      runtime.world,
      runtime.resourceManager,
      runtime.device,
      runtime.field
    );

    expect(renderableCount(runtime.world)).toBe(0);
    expect(instancedTotal(runtime.world)).toBe(
      colony.resourceNodes.filter((node) => node.kind !== 'mushroom_patch').length
    );

    const mushrooms = handle.batches.get('/models/r8-v10-champignons.glb');
    const carrots = handle.batches.get('/models/r8-v11-carotte-sauvage.glb');
    const broadleaf = handle.batches.get('/models/r8-v1-arbre.glb');

    expect(mushrooms?.instanced.instanceCount).toBe(0);
    expect(mushrooms?.instanced.castShadow).toBe(false);
    expect(carrots?.instanced.instanceCount).toBe(6);
    expect(carrots?.instanced.castShadow).toBe(false);
    const shoots = handle.batches.get('/models/r8-v17-pousse.glb')!.instanced.instanceCount;
    const grown = colony.resourceNodes.filter((node) => node.kind === 'broadleaf_tree' && node.growth >= 1).length;
    const young = countOf('broadleaf_tree') - grown;
    expect(shoots).toBeGreaterThan(0);
    expect(handle.batches.get('/models/r8-v16-jeune-arbre.glb')!.instanced.instanceCount).toBe(young - shoots);
    expect(young).toBeGreaterThan(shoots);
    expect(broadleaf?.instanced.instanceCount).toBe(countOf('broadleaf_tree') - young);
    expect(broadleaf?.instanced.castShadow).toBe(true);
  });

  it('updates only affected instance batches on depletion or season swap and skips GPU writes while remaining stays positive', async () => {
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

    runtime.writeBuffer.mockClear();
    const adults = colony.resourceNodes.filter((node) => node.kind === 'broadleaf_tree' && node.growth >= 1);
    const tree = adults[0]!;
    await syncResourceNodes(
      handle,
      runtime.scene,
      runtime.world,
      runtime.resourceManager,
      runtime.device,
      runtime.field,
      {
        ...colony,
        resourceNodes: colony.resourceNodes.map((node) =>
          node.id === tree.id ? { ...node, remaining: node.remaining * 0.5 } : node
        ),
      }
    );
    expect(runtime.writeBuffer).not.toHaveBeenCalled();

    const felled = { ...colony, resourceNodes: colony.resourceNodes.filter((node) => node.id !== tree.id) };
    const syncFelled = () =>
      syncResourceNodes(handle, runtime.scene, runtime.world, runtime.resourceManager, runtime.device, runtime.field, felled);
    await syncFelled();
    // Il reste à l’écran le temps de tomber.
    expect(runtime.writeBuffer).toHaveBeenCalledTimes(1);
    expect(handle.batches.get('/models/r8-v1-arbre.glb')?.instanced.instanceCount).toBe(adults.length);
    handle.departures.step(10);
    await syncFelled();
    expect(runtime.writeBuffer).toHaveBeenCalledTimes(2);
    expect(handle.batches.get('/models/r8-v1-arbre.glb')?.instanced.instanceCount).toBe(adults.length - 1);

    const bush = colony.resourceNodes.find((node) => node.kind === 'berry_bush')!;
    await syncResourceNodes(
      handle,
      runtime.scene,
      runtime.world,
      runtime.resourceManager,
      runtime.device,
      runtime.field,
      {
        ...colony,
        resourceNodes: colony.resourceNodes.map((node) =>
          node.id === bush.id ? { ...node, remaining: 0 } : node
        ),
      }
    );
    expect(handle.batches.get('/models/r8-v9-buisson-baies.glb')?.instanced.instanceCount).toBe(countOf('berry_bush') - 1);
    expect(handle.batches.get('/models/r8-v2-buisson.glb')?.instanced.instanceCount).toBe(1);

    const autumn = { ...colony, day: BALANCE.lateSummerDays + 1 };
    await syncResourceNodes(
      handle,
      runtime.scene,
      runtime.world,
      runtime.resourceManager,
      runtime.device,
      runtime.field,
      autumn
    );
    expect(handle.batches.get('/models/r8-v10-champignons.glb')?.instanced.instanceCount).toBe(6);
  });

  it('spawns only one InstancedMeshComponent batch per seasonal visual when concurrent syncs overlap a pending load', async () => {
    const runtime = sceneRuntime();
    const colony = createColony(1);
    const handle = await spawnResourceNodes(
      runtime.scene,
      runtime.world,
      runtime.resourceManager,
      runtime.device,
      runtime.field
    );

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

    expect(renderableCount(runtime.world)).toBe(0);
    expect(instancedBatchCount(runtime.world)).toBe(handle.batches.size);
    expect(handle.batches.get('/models/r8-v1-arbre.glb')?.instanced.instanceCount).toBe(0);
    expect(handle.batches.get('/models/r8-v12-arbre-hiver.glb')?.instanced.instanceCount).toBe(countOf('broadleaf_tree'));
    expect(handle.batches.get('/models/r8-v9-buisson-baies.glb')?.instanced.instanceCount).toBe(0);
    expect(handle.batches.get('/models/r8-v2-buisson.glb')?.instanced.instanceCount).toBe(countOf('berry_bush'));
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

  it('empties the hide frame once no raw hide is left, and fills it again', async () => {
    const runtime = sceneRuntime();
    const base = createColony(1);
    const handle = createDynamicStructures();
    const frame = { id: 'hide_frame:0', kind: 'hide_frame', position: { x: 6, z: 6 }, yaw: 0, state: 'standing' as const };
    const bare = { ...base, structures: [...base.structures, frame] };
    const shown = async (colony: typeof bare) => {
      const { scene, world, resourceManager, device, field } = runtime;
      await syncDynamicStructures(handle, scene, world, resourceManager, device, field, colony);
      return handle.nodes.get(frame.id)?.url;
    };

    expect(await shown(bare)).toBe('/models/r8-s22-cadre-peaux-vide.glb');
    expect(await shown(addStock(bare, 'hide', 2))).toBe('/models/r8-s11-cadre-peaux.glb');
    expect(await shown(bare)).toBe('/models/r8-s22-cadre-peaux-vide.glb');
    expect(handle.nodes.size).toBe(1);
  });

  it('moves a reused standing structure id to its new position', async () => {
    const runtime = sceneRuntime();
    const colony = createColony(1);
    const handle = createDynamicStructures();
    const firstPose = {
      ...colony,
      structures: [
        ...colony.structures,
        {
          id: 'hut:2',
          kind: 'hut',
          position: { x: 6, z: 6 },
          yaw: 0,
          state: 'standing' as const,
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
      firstPose
    );
    const spawned = handle.nodes.get('hut:2');
    expect(spawned).toBeDefined();

    await syncDynamicStructures(
      handle,
      runtime.scene,
      runtime.world,
      runtime.resourceManager,
      runtime.device,
      runtime.field,
      colony
    );
    await syncDynamicStructures(
      handle,
      runtime.scene,
      runtime.world,
      runtime.resourceManager,
      runtime.device,
      runtime.field,
      {
        ...colony,
        structures: [
          ...colony.structures,
          {
            id: 'hut:2',
            kind: 'hut',
            position: { x: -7.5, z: -8.5 },
            yaw: 0.4,
            state: 'standing' as const,
          },
        ],
      }
    );

    const moved = handle.nodes.get('hut:2');
    const transform = runtime.world.getComponent(moved!.node.entityId, TransformComponent);
    expect(transform?.position[0]).toBeCloseTo(-7.5);
    expect(transform?.position[2]).toBeCloseTo(-8.5);
  });
});

function sceneRuntime() {
  const world = new World();
  const scene = new Scene(world);
  const writeBuffer = vi.fn();
  const createBuffer = vi.fn((desc: GPUBufferDescriptor) => ({
    size: desc.size,
    destroy: vi.fn(),
  }));
  return {
    world,
    scene,
    field: bakeValley(),
    writeBuffer,
    createBuffer,
    device: {
      createBuffer,
      queue: { writeBuffer },
    } as unknown as GPUDevice,
    resourceManager: { uploadMesh() {} } as unknown as ResourceManager,
  };
}

function renderableCount(world: World): number {
  return [...world.query<[RenderableComponent]>([RenderableComponent]).iter()].length;
}

function instancedBatchCount(world: World): number {
  return [...world.query<[InstancedMeshComponent]>([InstancedMeshComponent]).iter()].length;
}

function instancedTotal(world: World): number {
  let total = 0;
  for (const [, [instanced]] of world.query<[InstancedMeshComponent]>([InstancedMeshComponent]).iter()) {
    total += instanced.instanceCount;
  }
  return total;
}

function worldHasHidden(world: World, entityId: number): boolean {
  return world.hasComponent(entityId, HiddenComponent);
}
