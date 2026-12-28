import {
  InstancedMeshComponent,
  SceneNode,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { vec3 } from 'gl-matrix';
import { RIVER, ROCKS, type TreeKind } from '../layout';
import { grassCover } from './grassRelief';
import { packMeadowScatterInstances } from './meadowScatter';
import type { Season } from '../../game/clock';
import { loadUploadedProp, PROP_GROUND_SINK, treeModel } from './propModels';
import { distanceToRiver, sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

type LoadedTree = Awaited<ReturnType<typeof loadUploadedProp>>;

export type ValleyTreeHandle = {
  world: World;
  resourceManager: ResourceManager;
  device: GPUDevice;
  field: ValleyHeightfield;
  placed: TreeLayout[];
  broadleafEntity: number;
  season: Season;
  models: Partial<Record<Season, LoadedTree>>;
  swapping: boolean;
};

export const TREE_HEIGHT = 3.2;

export type TreeLayout = {
  kind: TreeKind;
  x: number;
  z: number;
  yaw: number;
  scale: number;
};

export type RockLayout = {
  x: number;
  z: number;
  yaw: number;
  scale: number;
  sx: number;
  sy: number;
  sz: number;
};

type Grove = {
  x: number;
  z: number;
  radius: number;
  spacing: number;
  keep: number;
  firChance: number;
  seed: number;
};

const GROVES: Grove[] = [
  { x: -20.2, z: 1.4, radius: 8.4, spacing: 2.55, keep: 0.84, firChance: 0.48, seed: 4.2 },
  { x: -17.6, z: 13.8, radius: 6.8, spacing: 2.7, keep: 0.72, firChance: 0.58, seed: 11.3 },
];

const LONERS = [
  { x: 16.8, z: -14.2, seed: 2.1 },
  { x: 21.4, z: 3.6, seed: 5.4 },
  { x: -25.8, z: -10.4, seed: 8.2 },
  { x: 14.6, z: 22.8, seed: 9.1 },
  { x: 23.6, z: -8.6, seed: 12.6 },
  { x: -22.4, z: 20.6, seed: 14.3 },
  { x: 25.8, z: 10.2, seed: 16.8 },
  { x: 8.8, z: -24.4, seed: 18.1 },
] as const;

export function collectValleyTrees(): TreeLayout[] {
  const trees: TreeLayout[] = [];
  for (const grove of GROVES) {
    collectGrove(trees, grove);
  }
  for (const loner of LONERS) {
    placeLoner(trees, loner.x, loner.z, loner.seed);
  }
  return trees;
}

export function collectValleyRocks(): RockLayout[] {
  return ROCKS.map((rock, index) => ({
    x: rock.x + (hash(rock.x + 1.7, rock.z) - 0.5) * 1.1,
    z: rock.z + (hash(rock.z - 2.3, rock.x) - 0.5) * 1.1,
    yaw: hash(rock.x, rock.z + index) * Math.PI * 2,
    scale: 0.84 + hash(rock.x - 3.1, rock.z + 0.8) * 0.32,
    sx: rock.sx,
    sy: rock.sy,
    sz: rock.sz,
  }));
}

export async function spawnValleyTrees(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield
): Promise<ValleyTreeHandle> {
  const placed = collectValleyTrees().filter((tree) => tree.x <= -6);
  let broadleafEntity = 0;
  const models: Partial<Record<Season, LoadedTree>> = {};
  for (const kind of ['broadleaf', 'fir'] as const) {
    const loaded = await loadUploadedProp(resourceManager, device, treeModel(kind), 'tree');
    resourceManager.uploadMesh(loaded.mesh);
    if (kind === 'broadleaf') models.lateSummer = loaded;
    const node = spawnTreeBatch(
      scene,
      world,
      device,
      loaded.mesh,
      loaded.material,
      treeInstances(placed, kind, loaded, field),
      kind
    );
    if (kind === 'broadleaf') broadleafEntity = node.entityId;
  }
  return {
    world,
    resourceManager,
    device,
    field,
    placed,
    broadleafEntity,
    season: 'lateSummer',
    models,
    swapping: false,
  };
}

export async function syncValleyTreeSeason(handle: ValleyTreeHandle, season: Season): Promise<void> {
  if (handle.season === season || handle.swapping) return;
  handle.swapping = true;
  try {
    await swapBroadleafSeason(handle, season);
  } finally {
    handle.swapping = false;
  }
}

async function swapBroadleafSeason(handle: ValleyTreeHandle, season: Season): Promise<void> {
  const loaded = await cachedSeasonTree(handle, season);
  const instanced = handle.world.getComponent(handle.broadleafEntity, InstancedMeshComponent);
  if (!instanced) return;
  const instances = treeInstances(handle.placed, 'broadleaf', loaded, handle.field);
  const packed = packMeadowScatterInstances(instances);
  if (packed.byteLength > 0) {
    handle.device.queue.writeBuffer(
      instanced.instanceBuffer,
      0,
      packed.buffer as ArrayBuffer,
      packed.byteOffset,
      packed.byteLength
    );
  }
  instanced.mesh = loaded.mesh;
  instanced.material = loaded.material;
  instanced.instanceCount = instances.length;
  handle.season = season;
}

async function cachedSeasonTree(handle: ValleyTreeHandle, season: Season): Promise<LoadedTree> {
  const key = season === 'winter' ? 'winter' : 'lateSummer';
  const hit = handle.models[key];
  if (hit) return hit;
  const loaded = await loadUploadedProp(handle.resourceManager, handle.device, treeModel('broadleaf', season), 'tree');
  handle.resourceManager.uploadMesh(loaded.mesh);
  handle.models[key] = loaded;
  return loaded;
}

function treeInstances(
  placed: readonly TreeLayout[],
  kind: TreeKind,
  loaded: LoadedTree,
  field: ValleyHeightfield
): Array<{ x: number; y: number; z: number; yaw: number; scale: number }> {
  const meshHeight = Math.max(loaded.parsed.max[1] - loaded.parsed.min[1], 1e-5);
  return placed
    .filter((tree) => tree.kind === kind)
    .map((tree) => {
      const scale = (TREE_HEIGHT * tree.scale) / meshHeight;
      return {
        x: tree.x,
        y: sampleValleyHeight(field, tree.x, tree.z) - loaded.parsed.min[1] * scale - PROP_GROUND_SINK,
        z: tree.z,
        yaw: tree.yaw,
        scale,
      };
    });
}

function collectGrove(trees: TreeLayout[], grove: Grove): void {
  const startX = grove.x - grove.radius;
  const endX = grove.x + grove.radius;
  const startZ = grove.z - grove.radius;
  const endZ = grove.z + grove.radius;

  for (let z = startZ; z <= endZ; z += grove.spacing) {
    for (let x = startX; x <= endX; x += grove.spacing) {
      const jitterX = (hash(x + grove.seed, z) - 0.5) * grove.spacing * 0.9;
      const jitterZ = (hash(x, z + grove.seed) - 0.5) * grove.spacing * 0.9;
      const px = x + jitterX;
      const pz = z + jitterZ;
      const edge = grove.radius * (0.78 + hash(px + grove.seed, pz - grove.seed) * 0.28);
      if (Math.hypot(px - grove.x, pz - grove.z) > edge) continue;
      if (hash(px - grove.seed, pz + grove.seed) > grove.keep) continue;
      plantTree(trees, px, pz, grove.seed, grove.firChance);
    }
  }
}

function placeLoner(trees: TreeLayout[], x: number, z: number, seed: number): void {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const px = x + (hash(x + seed + attempt, z) - 0.5) * 5.2;
    const pz = z + (hash(z - seed, x + attempt) - 0.5) * 5.2;
    if (plantTree(trees, px, pz, seed, 0.48)) return;
  }
}

function plantTree(
  trees: TreeLayout[],
  x: number,
  z: number,
  seed: number,
  firChance: number
): boolean {
  if (!canPlant(x, z, trees)) return false;
  trees.push({
    kind: hash(x + seed, z - seed) < firChance ? 'fir' : 'broadleaf',
    x,
    z,
    yaw: hash(x, z + seed) * Math.PI * 2,
    scale: 0.78 + hash(x - seed, z) * 0.58,
  });
  return true;
}

function canPlant(x: number, z: number, trees: readonly TreeLayout[]): boolean {
  if (Math.hypot(x, z) <= 16) return false;
  if (x < -38 || x > 38 || z < -38 || z > 38) return false;
  if (grassCover(x, z) <= 0) return false;
  if (distanceToRiver(x, z) <= RIVER.carveWidth + 1.2) return false;
  return trees.every((tree) => Math.hypot(tree.x - x, tree.z - z) >= 2.15);
}

function spawnTreeBatch(
  scene: Scene,
  world: World,
  device: GPUDevice,
  mesh: Awaited<ReturnType<typeof loadUploadedProp>>['mesh'],
  material: Awaited<ReturnType<typeof loadUploadedProp>>['material'],
  instances: readonly { x: number; y: number; z: number; yaw: number; scale: number }[],
  kind: TreeKind
): SceneNode {
  const capacity = Math.max(instances.length, 1);
  const buffer = device.createBuffer({
    label: `ValleyTrees-${kind}`,
    size: capacity * 36 * 4,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
  });
  const packed = packMeadowScatterInstances(instances);
  if (packed.byteLength > 0) {
    device.queue.writeBuffer(buffer, 0, packed.buffer as ArrayBuffer, packed.byteOffset, packed.byteLength);
  }

  const node = new SceneNode(`ValleyTrees-${kind}`, world);
  scene.add(node);
  const transform = world.getComponent(node.entityId, TransformComponent);
  if (transform) {
    vec3.set(transform.position, 0, 0, 0);
    transform.updateLocalTransform();
  }

  const instanced = new InstancedMeshComponent(
    mesh,
    material,
    buffer,
    instances.length,
    Number.POSITIVE_INFINITY,
    0,
    undefined,
    undefined,
    true
  );
  instanced.castShadow = true;
  world.addComponent(node.entityId, instanced);
  return node;
}

function hash(x: number, z: number): number {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return value - Math.floor(value);
}
