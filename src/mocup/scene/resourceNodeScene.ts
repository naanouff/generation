import {
  InstancedMeshComponent,
  SceneNode,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { vec3 } from 'gl-matrix';
import { seasonForDay, type Season } from '../../game/clock';
import type { Colony } from '../../game/colony';
import type { ResourceNodeKind } from '../../game/model/resourceNodes';
import { createValleyResourceNodes } from '../../game/model/valleyNodesPreset';
import { MEADOW_SCATTER_STRIDE, packMeadowScatterInstances } from '../blockout/meadowScatter';
import { loadUploadedProp, propPlacement } from '../blockout/propModels';
import { sampleValleyHeight, type ValleyHeightfield } from '../blockout/valleyHeight';

const INSTANCE_BUFFER_USAGE =
  typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST : 0x28;
const MIN_BATCH_CAPACITY = 8;

type LoadedProp = Awaited<ReturnType<typeof loadUploadedProp>>;

type VisualSpec = {
  url: string;
  id: string;
  height: number;
  castShadow: boolean;
  foliage?: 'tree' | 'bush';
};

type NodeEntry = {
  id: string;
  kind: ResourceNodeKind;
  position: { x: number; z: number };
  yaw: number;
  scale?: number;
  remaining: number;
};

export type ResourceNodeBatch = {
  node: SceneNode;
  instanced: InstancedMeshComponent;
  loaded: LoadedProp;
  spec: VisualSpec;
  buffer: GPUBuffer;
  capacity: number;
  signature: string;
};

export type ResourceNodeSceneHandle = {
  batches: Map<string, ResourceNodeBatch>;
  props: Map<string, LoadedProp>;
  inFlightProps: Map<string, Promise<LoadedProp>>;
  inFlightBatches: Map<string, Promise<ResourceNodeBatch>>;
  appliedSignature: string;
  syncSeq: number;
  pendingSyncs: number;
};

const NODE_MODELS: Record<ResourceNodeKind, VisualSpec> = {
  broadleaf_tree: {
    url: '/models/r8-v1-arbre.glb',
    id: 'r8-v1',
    height: 3.2,
    castShadow: true,
    foliage: 'tree',
  },
  fir_tree: {
    url: '/models/r8-v8-sapin.glb',
    id: 'r8-v8',
    height: 3.2,
    castShadow: true,
    foliage: 'tree',
  },
  stone_boulder: {
    url: '/models/r8-r1-gros-bloc.glb',
    id: 'r8-r1',
    height: 0.9,
    castShadow: true,
  },
  stone_outcrop: {
    url: '/models/r8-l3-rocher-rive.glb',
    id: 'r8-l3',
    height: 0.45,
    castShadow: true,
  },
  berry_bush: {
    url: '/models/r8-v9-buisson-baies.glb',
    id: 'r8-v9',
    height: 0.74,
    castShadow: true,
    foliage: 'bush',
  },
  mushroom_patch: {
    url: '/models/r8-v10-champignons.glb',
    id: 'r8-v10',
    height: 0.32,
    castShadow: false,
  },
  wild_carrot: {
    url: '/models/r8-v11-carotte-sauvage.glb',
    id: 'r8-v11',
    height: 0.35,
    castShadow: false,
  },
  nest: {
    url: '/models/r8-v13-nid.glb',
    id: 'r8-v13',
    height: 0.26,
    castShadow: false,
  },
};

const EMPTY_NEST: VisualSpec = {
  url: '/models/r8-v14-nid-vide.glb',
  id: 'r8-v14',
  height: 0.2,
  castShadow: false,
};

const EMPTY_BUSH: VisualSpec = {
  url: '/models/r8-v2-buisson.glb',
  id: 'r8-v2',
  height: 0.74,
  castShadow: true,
  foliage: 'bush',
};

const WINTER_TREE: VisualSpec = {
  url: '/models/r8-v12-arbre-hiver.glb',
  id: 'r8-v12',
  height: 3.2,
  castShadow: true,
  foliage: 'tree',
};

export async function spawnResourceNodes(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield
): Promise<ResourceNodeSceneHandle> {
  const handle: ResourceNodeSceneHandle = {
    batches: new Map(),
    props: new Map(),
    inFlightProps: new Map(),
    inFlightBatches: new Map(),
    appliedSignature: '',
    syncSeq: 0,
    pendingSyncs: 0,
  };
  await applyResourceNodeBatches(
    handle,
    scene,
    world,
    resourceManager,
    device,
    field,
    createValleyResourceNodes(),
    'lateSummer'
  );
  return handle;
}

export async function syncResourceNodes(
  handle: ResourceNodeSceneHandle,
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield,
  colony: Colony
): Promise<void> {
  await applyResourceNodeBatches(
    handle,
    scene,
    world,
    resourceManager,
    device,
    field,
    colony.resourceNodes,
    seasonForDay(colony.day)
  );
}

async function applyResourceNodeBatches(
  handle: ResourceNodeSceneHandle,
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield,
  nodes: readonly NodeEntry[],
  season: Season
): Promise<void> {
  const desired = groupNodesByVisual(nodes, season);
  const signature = sceneSignature(desired);
  if (signature === handle.appliedSignature && handle.pendingSyncs === 0) return;

  const seq = ++handle.syncSeq;
  handle.pendingSyncs += 1;
  try {
    await Promise.all(
      [...desired.values()].map(({ spec, instances }) =>
        ensureBatch(
          handle,
          scene,
          world,
          resourceManager,
          device,
          spec,
          Math.max(instances.length, MIN_BATCH_CAPACITY)
        )
      )
    );
    if (seq !== handle.syncSeq) return;

    for (const [url, batch] of handle.batches) {
      const instances = desired.get(url)?.instances ?? [];
      updateBatchInstances(device, field, batch, instances);
    }
    handle.appliedSignature = signature;
  } finally {
    handle.pendingSyncs -= 1;
  }
}

function groupNodesByVisual(
  nodes: readonly NodeEntry[],
  season: Season
): Map<string, { spec: VisualSpec; instances: NodeEntry[] }> {
  const grouped = new Map<string, { spec: VisualSpec; instances: NodeEntry[] }>();
  for (const instance of nodes) {
    const spec = visualModel(instance.kind, instance.remaining, season);
    let group = grouped.get(spec.url);
    if (!group) {
      group = { spec, instances: [] };
      grouped.set(spec.url, group);
    }
    if (nodeVisible(instance.kind, instance.remaining, season)) {
      group.instances.push(instance);
    }
  }
  return grouped;
}

function sceneSignature(grouped: Map<string, { spec: VisualSpec; instances: NodeEntry[] }>): string {
  const parts: string[] = [];
  for (const [url, { instances }] of grouped) {
    if (instances.length === 0) continue;
    parts.push(`${url}[${batchSignature(instances)}]`);
  }
  return parts.sort().join('|');
}

function batchSignature(instances: readonly NodeEntry[]): string {
  return instances
    .map((entry) => `${entry.id}@${entry.position.x},${entry.position.z},${entry.yaw},${entry.scale ?? 1}`)
    .join(';');
}

function ensureBatch(
  handle: ResourceNodeSceneHandle,
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  spec: VisualSpec,
  initialCapacity: number
): Promise<ResourceNodeBatch> {
  const existing = handle.batches.get(spec.url);
  if (existing) return Promise.resolve(existing);
  const pending = handle.inFlightBatches.get(spec.url);
  if (pending) return pending;

  const task = createBatch(handle, scene, world, resourceManager, device, spec, initialCapacity);
  handle.inFlightBatches.set(spec.url, task);
  return task.finally(() => {
    handle.inFlightBatches.delete(spec.url);
  });
}

async function createBatch(
  handle: ResourceNodeSceneHandle,
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  spec: VisualSpec,
  initialCapacity: number
): Promise<ResourceNodeBatch> {
  const loaded = await cachedProp(handle, resourceManager, device, spec);
  const capacity = Math.max(initialCapacity, 1);
  const buffer = createInstanceBuffer(device, spec.id, capacity);

  const node = new SceneNode(`ResourceNodes-${spec.id}`, world);
  scene.add(node);
  const transform = world.getComponent(node.entityId, TransformComponent);
  if (transform) {
    vec3.set(transform.position, 0, 0, 0);
    transform.updateLocalTransform();
  }

  const instanced = new InstancedMeshComponent(
    loaded.mesh,
    loaded.material,
    buffer,
    0,
    Number.POSITIVE_INFINITY,
    0,
    undefined,
    undefined,
    spec.castShadow
  );
  instanced.castShadow = spec.castShadow;
  world.addComponent(node.entityId, instanced);

  const batch: ResourceNodeBatch = {
    node,
    instanced,
    loaded,
    spec,
    buffer,
    capacity,
    signature: '',
  };
  handle.batches.set(spec.url, batch);
  return batch;
}

function updateBatchInstances(
  device: GPUDevice,
  field: ValleyHeightfield,
  batch: ResourceNodeBatch,
  instances: readonly NodeEntry[]
): void {
  const nextSignature = batchSignature(instances);
  if (batch.signature === nextSignature) return;

  if (instances.length === 0) {
    batch.instanced.instanceCount = 0;
    batch.signature = '';
    return;
  }

  if (instances.length > batch.capacity) {
    const nextCapacity = Math.max(instances.length, batch.capacity * 2);
    const nextBuffer = createInstanceBuffer(device, batch.spec.id, nextCapacity);
    batch.buffer.destroy?.();
    batch.buffer = nextBuffer;
    batch.instanced.instanceBuffer = nextBuffer;
    batch.capacity = nextCapacity;
  }

  const poses = instances.map((instance) =>
    propPlacement({
      groundY: sampleValleyHeight(field, instance.position.x, instance.position.z),
      minY: batch.loaded.parsed.min[1],
      maxY: batch.loaded.parsed.max[1],
      targetHeight: batch.spec.height * (instance.scale ?? 1),
      x: instance.position.x,
      z: instance.position.z,
      yaw: instance.yaw,
    })
  );
  const packed = packMeadowScatterInstances(poses);
  if (packed.byteLength > 0) {
    device.queue.writeBuffer(
      batch.buffer,
      0,
      packed.buffer as ArrayBuffer,
      packed.byteOffset,
      packed.byteLength
    );
  }
  batch.instanced.instanceCount = instances.length;
  batch.signature = nextSignature;
}

function createInstanceBuffer(device: GPUDevice, id: string, capacity: number): GPUBuffer {
  return device.createBuffer({
    label: `ResourceNodes-${id}`,
    size: capacity * MEADOW_SCATTER_STRIDE * 4,
    usage: INSTANCE_BUFFER_USAGE,
  });
}

function visualModel(kind: ResourceNodeKind, remaining: number, season: Season): VisualSpec {
  if (kind === 'broadleaf_tree' && season === 'winter') return WINTER_TREE;
  if (kind === 'berry_bush' && (remaining <= 0 || season === 'winter' || season === 'spring')) {
    return EMPTY_BUSH;
  }
  if (kind === 'nest' && (remaining < 1 || season === 'winter' || season === 'spring')) return EMPTY_NEST;
  return NODE_MODELS[kind];
}

function nodeVisible(kind: ResourceNodeKind, remaining: number, season: Season): boolean {
  if (kind === 'mushroom_patch') return remaining > 0 && season === 'autumn';
  if (kind === 'berry_bush') return true;
  return remaining > 0;
}

function cachedProp(
  handle: ResourceNodeSceneHandle,
  resourceManager: ResourceManager,
  device: GPUDevice,
  spec: VisualSpec
): Promise<LoadedProp> {
  const hit = handle.props.get(spec.url);
  if (hit) return Promise.resolve(hit);
  const pending = handle.inFlightProps.get(spec.url);
  if (pending) return pending;

  const task = loadUploadedProp(resourceManager, device, { id: spec.id, url: spec.url }, spec.foliage).then(
    (loaded) => {
      resourceManager.uploadMesh(loaded.mesh);
      handle.props.set(spec.url, loaded);
      return loaded;
    }
  );
  handle.inFlightProps.set(spec.url, task);
  return task.finally(() => {
    handle.inFlightProps.delete(spec.url);
  });
}

export type ResourceNodeOutlineResolved = {
  key: string;
  mesh: LoadedProp['mesh'];
  spec: VisualSpec;
  minY: number;
  height: number;
  pose: { x: number; y: number; z: number; yaw: number; scale: number };
};

export function resolveResourceNodeOutline(
  handle: ResourceNodeSceneHandle,
  field: ValleyHeightfield,
  colony: Colony,
  id: string
): ResourceNodeOutlineResolved | null {
  const instance = colony.resourceNodes.find((entry) => entry.id === id);
  if (!instance) return null;
  const season = seasonForDay(colony.day);
  if (!nodeVisible(instance.kind, instance.remaining, season)) return null;
  const spec = visualModel(instance.kind, instance.remaining, season);
  const loaded = handle.props.get(spec.url);
  if (!loaded) return null;
  const pose = propPlacement({
    groundY: sampleValleyHeight(field, instance.position.x, instance.position.z),
    minY: loaded.parsed.min[1],
    maxY: loaded.parsed.max[1],
    targetHeight: spec.height * (instance.scale ?? 1),
    x: instance.position.x,
    z: instance.position.z,
    yaw: instance.yaw,
  });
  return {
    key: `node:${id}:${spec.id}@${pose.x},${pose.z},${pose.yaw},${pose.scale}`,
    mesh: loaded.mesh,
    spec,
    minY: loaded.parsed.min[1],
    height: Math.max(loaded.parsed.max[1] - loaded.parsed.min[1], 1e-5),
    pose,
  };
}

export function resourceNodeWorldPoint(
  field: ValleyHeightfield,
  colony: Colony,
  id: string
): [number, number, number] | null {
  const node = colony.resourceNodes.find((entry) => entry.id === id);
  if (!node) return null;
  return [node.position.x, sampleValleyHeight(field, node.position.x, node.position.z) + 0.8, node.position.z];
}
