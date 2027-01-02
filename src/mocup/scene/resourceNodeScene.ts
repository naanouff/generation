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
import type { ResourceNodeInstance, ResourceNodeKind } from '../../game/model/resourceNodes';
import { createValleyResourceNodes } from '../../game/model/valleyNodesPreset';
import { ownShare, seasonLookAt, type SeasonLook } from '../../gameView/seasonLook';
import { MEADOW_SCATTER_STRIDE, packMeadowScatterInstances, type PackedInstancePose } from '../blockout/meadowScatter';
import { loadUploadedProp, propPlacement } from '../blockout/propModels';
import { sampleValleyHeight, type ValleyHeightfield } from '../blockout/valleyHeight';
import { createDepartures, type Departures } from './departingNodes';
import { stepped } from './seasonScene';

const INSTANCE_BUFFER_USAGE =
  typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST : 0x28;
const MIN_BATCH_CAPACITY = 8;

type LoadedProp = Awaited<ReturnType<typeof loadUploadedProp>>;

type VisualSpec = {
  url: string;
  id: string;
  height: number;
  castShadow: boolean;
  foliage?: 'tree' | 'evergreen' | 'bareTree' | 'bush';
};

type NodeEntry = Pick<ResourceNodeInstance, 'id' | 'kind' | 'position' | 'yaw' | 'remaining' | 'growth' | 'diedOn'> & {
  scale?: number;
};

/** Un modèle à dessiner pour un gisement. Un arbre qui perd ses feuilles en a deux, le vert et le nu. */
type NodeVisual = NodeEntry & { size: number; color: readonly [number, number, number] };

type VisualGroup = { spec: VisualSpec; instances: NodeVisual[] };

export type ResourceNodeBatch = {
  node: SceneNode;
  instanced: InstancedMeshComponent;
  loaded: LoadedProp;
  spec: VisualSpec;
  buffer: GPUBuffer;
  capacity: number;
  signature: string;
  poses: PackedInstancePose[];
};

export type ResourceNodeSceneHandle = {
  batches: Map<string, ResourceNodeBatch>;
  props: Map<string, LoadedProp>;
  inFlightProps: Map<string, Promise<LoadedProp>>;
  inFlightBatches: Map<string, Promise<ResourceNodeBatch>>;
  /** Les arbres qui tombent et les rochers qui s’effritent : la partie ne les a plus, l’écran les garde un instant. */
  departures: Departures;
  appliedSignature: string;
  syncSeq: number;
  pendingSyncs: number;
  /** Ce qui est à l’écran : rien à grouper tant que ces trois-là n’ont pas bougé. */
  shown: { nodes: readonly NodeEntry[]; season: Season; leaves: number } | null;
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
    foliage: 'evergreen',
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
    height: 0.2,
    castShadow: false,
  },
  stump: {
    url: '/models/r8-v15-souche.glb',
    id: 'r8-v15',
    height: 0.45,
    castShadow: true,
  },
};

/** Tant qu’il grandit, un feuillu a la silhouette grêle d’un jeune arbre. */
const YOUNG_TREE: VisualSpec = {
  url: '/models/r8-v16-jeune-arbre.glb',
  id: 'r8-v16',
  height: 3.2,
  castShadow: true,
  foliage: 'tree',
};

/** À peine sorti de terre, il n’a qu’une tige et quelques feuilles. */
const TREE_SHOOT: VisualSpec = {
  url: '/models/r8-v17-pousse.glb',
  id: 'r8-v17',
  height: 1.7,
  castShadow: true,
  foliage: 'bush',
};
/** Croissance à partir de laquelle la pousse devient un jeune arbre. */
const SHOOT_UNTIL = 0.25;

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
  foliage: 'bareTree',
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
    departures: createDepartures(),
    appliedSignature: '',
    syncSeq: 0,
    pendingSyncs: 0,
    shown: null,
  };
  await applyResourceNodeBatches(
    handle,
    scene,
    world,
    resourceManager,
    device,
    field,
    createValleyResourceNodes(),
    'lateSummer',
    seasonLookAt(1, 0)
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
  colony: Colony,
  look: SeasonLook = seasonLookAt(colony.day, colony.hour)
): Promise<void> {
  await applyResourceNodeBatches(
    handle,
    scene,
    world,
    resourceManager,
    device,
    field,
    handle.departures.drawn(colony),
    seasonForDay(colony.day),
    look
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
  season: Season,
  look: SeasonLook
): Promise<void> {
  const { shown } = handle;
  const idle = handle.pendingSyncs === 0;
  if (idle && shown?.nodes === nodes && shown.season === season && shown.leaves === look.leaves) return;
  const asked = { nodes, season, leaves: look.leaves };
  const desired = groupNodesByVisual(nodes, season, look);
  const signature = sceneSignature(desired);
  if (signature === handle.appliedSignature && idle) {
    handle.shown = asked;
    return;
  }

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
    handle.shown = asked;
  } finally {
    handle.pendingSyncs -= 1;
  }
}

function groupNodesByVisual(nodes: readonly NodeEntry[], season: Season, look: SeasonLook): Map<string, VisualGroup> {
  const grouped = new Map<string, VisualGroup>();
  for (const node of nodes) {
    const visible = nodeVisible(node, season);
    for (const { spec, color } of visualsOf(node, season, look)) {
      let group = grouped.get(spec.url);
      if (!group) {
        group = { spec, instances: [] };
        grouped.set(spec.url, group);
      }
      if (visible) group.instances.push({ ...node, size: sizeOf(node), color });
    }
  }
  return grouped;
}

function sceneSignature(grouped: Map<string, VisualGroup>): string {
  const parts: string[] = [];
  for (const [url, { instances }] of grouped) {
    if (instances.length === 0) continue;
    parts.push(`${url}[${batchSignature(instances)}]`);
  }
  return parts.sort().join('|');
}

function batchSignature(instances: readonly NodeVisual[]): string {
  return instances
    .map((entry) => `${entry.id}@${entry.position.x},${entry.position.z},${entry.yaw},${entry.size},${entry.color}`)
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
    poses: [],
  };
  handle.batches.set(spec.url, batch);
  return batch;
}

function updateBatchInstances(
  device: GPUDevice,
  field: ValleyHeightfield,
  batch: ResourceNodeBatch,
  instances: readonly NodeVisual[]
): void {
  const nextSignature = batchSignature(instances);
  if (batch.signature === nextSignature) return;

  if (instances.length === 0) {
    batch.instanced.instanceCount = 0;
    batch.signature = '';
    batch.poses = [];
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

  const poses = instances.map((instance) => ({
    ...nodePose(field, batch.loaded, batch.spec, instance),
    color: instance.color,
  }));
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
  batch.poses = poses;
  batch.signature = nextSignature;
}

function nodePose(field: ValleyHeightfield, loaded: LoadedProp, spec: VisualSpec, node: NodeEntry) {
  return propPlacement({
    groundY: sampleValleyHeight(field, node.position.x, node.position.z),
    minY: loaded.parsed.min[1],
    maxY: loaded.parsed.max[1],
    targetHeight: spec.height * sizeOf(node),
    x: node.position.x,
    z: node.position.z,
    yaw: node.yaw,
  });
}

function createInstanceBuffer(device: GPUDevice, id: string, capacity: number): GPUBuffer {
  return device.createBuffer({
    label: `ResourceNodes-${id}`,
    size: capacity * MEADOW_SCATTER_STRIDE * 4,
    usage: INSTANCE_BUFFER_USAGE,
  });
}

const HEALTHY = [1, 1, 1] as const;
/** Une plante morte : plus de vigueur pour les feuillages, une teinte fanée pour les autres. */
const DEAD_LIFE = [0, 1, 1] as const;
const WITHERED = [0.45, 0.33, 0.24] as const;
const SMALLEST = 0.22;

function visualsOf(node: NodeEntry, season: Season, look: SeasonLook): Array<{ spec: VisualSpec; color: NodeVisual['color'] }> {
  const { kind, remaining } = node;
  const own = ownHue(node);
  const dead = node.diedOn !== null;
  if (kind === 'broadleaf_tree') {
    const leaves = dead ? 0 : stepped(ownShare(look.leaves, own));
    const bare = { spec: WINTER_TREE, color: [dead ? 0 : 1, 0, own] as const };
    if (leaves <= 0) return [bare];
    const leafy = { spec: broadleafSpec(node.growth), color: [1, leaves, own] as const };
    return leaves >= 1 ? [leafy] : [leafy, bare];
  }
  if (kind === 'fir_tree') return [{ spec: NODE_MODELS[kind], color: dead ? DEAD_LIFE : HEALTHY }];
  const resting = season === 'winter' || season === 'spring';
  if (kind === 'berry_bush') {
    return [{ spec: remaining <= 0 || resting ? EMPTY_BUSH : NODE_MODELS[kind], color: [1, 1, own] }];
  }
  if (kind === 'nest' && (remaining < 1 || season === 'winter')) return [{ spec: EMPTY_NEST, color: HEALTHY }];
  return [{ spec: NODE_MODELS[kind], color: dead ? WITHERED : HEALTHY }];
}

function broadleafSpec(growth: number): VisualSpec {
  if (growth >= 1) return NODE_MODELS.broadleaf_tree;
  return growth < SHOOT_UNTIL ? TREE_SHOOT : YOUNG_TREE;
}

export function sizeOf(node: Pick<NodeEntry, 'growth' | 'scale'>): number {
  return (node.scale ?? 1) * (SMALLEST + (1 - SMALLEST) * node.growth);
}

/** La nuance d’automne d’une plante, la même toute la partie. */
function ownHue(node: NodeEntry): number {
  const value = Math.sin(node.position.x * 127.1 + node.position.z * 311.7) * 43758.5453;
  return stepped(value - Math.floor(value), 100);
}

function nodeVisible(node: NodeEntry, season: Season): boolean {
  const { kind, remaining } = node;
  if (kind === 'mushroom_patch') return remaining > 0 && (season === 'autumn' || node.diedOn !== null);
  if (kind === 'berry_bush' || kind === 'stump') return true;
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
  if (!nodeVisible(instance, season)) return null;
  const { spec } = visualsOf(instance, season, seasonLookAt(colony.day, colony.hour))[0]!;
  const loaded = handle.props.get(spec.url);
  if (!loaded) return null;
  const pose = nodePose(field, loaded, spec, instance);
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
