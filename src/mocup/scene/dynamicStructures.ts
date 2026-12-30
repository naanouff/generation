import {
  TransformComponent,
  type ResourceManager,
  type Scene,
  type SceneNode,
  type World,
} from '@naanouff/w3dts-core';
import type { Colony } from '../../game/colony';
import { bareSoilOf } from '../../gameView/landRing';
import { setBareSoil, setGrassFreeSpots } from '../blockout/groundWear';
import { applyMeshVisibility } from '../blockout/meshVisibility';
import { applyPose, spawnMesh } from '../blockout/spawn';
import { isStockPile, STOCK_PILE_RADIUS } from '../blockout/stockLayout';
import {
  loadStructureModel,
  structureModel,
  structurePlacement,
  type StructureModel,
} from '../blockout/structureModels';
import { sampleValleyHeight, type ValleyHeightfield } from '../blockout/valleyHeight';
import { createGiftReveal, type GiftReveal } from './giftReveal';

type StructureNode = {
  node: SceneNode;
  scale: number;
  minY: number;
  maxY: number;
};

export type DynamicStructureHandle = {
  nodes: Map<string, StructureNode>;
  inFlight: Map<string, Promise<StructureNode>>;
  applied: Map<string, number>;
  reveal: GiftReveal;
};

export function createDynamicStructures(): DynamicStructureHandle {
  return { nodes: new Map(), inFlight: new Map(), applied: new Map(), reveal: createGiftReveal() };
}

export async function syncDynamicStructures(
  handle: DynamicStructureHandle,
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield,
  colony: Colony
): Promise<void> {
  const soil = bareSoilOf(colony.structures);
  setBareSoil(soil);
  setGrassFreeSpots([
    ...soil,
    ...colony.structures.flatMap(({ kind, state, position }) => {
      if (state !== 'standing') return [];
      const radius = isStockPile(kind) ? STOCK_PILE_RADIUS[kind] : structureModel(kind)?.grassFreeRadius;
      return radius ? [{ x: position.x, z: position.z, radius }] : [];
    }),
  ]);
  const keep = new Set<string>();
  for (const structure of colony.structures) {
    if (structure.state !== 'standing' && structure.state !== 'site') continue;
    const model = structureModel(structure.kind);
    if (!model) continue;
    keep.add(structure.id);
    let entry = handle.nodes.get(structure.id);
    if (!entry) {
      entry = await ensureStructure(handle, scene, world, resourceManager, device, field, structure, model);
    }
    applyStructurePose(world, field, structure, model, entry);
    const standing = structure.state === 'standing';
    const share = standing ? handle.reveal.share(structure.id, structure.kind, performance.now()) : 0;
    applyStructureScale(handle, world, structure.id, entry, entry.scale * share, standing);
  }
  for (const [id, entry] of handle.nodes) {
    if (keep.has(id)) continue;
    handle.reveal.forget(id);
    applyStructureScale(handle, world, id, entry, 0, false);
  }
  handle.reveal.settle();
}

async function ensureStructure(
  handle: DynamicStructureHandle,
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield,
  structure: Colony['structures'][number],
  model: StructureModel
): Promise<StructureNode> {
  const existing = handle.nodes.get(structure.id);
  if (existing) return existing;
  const pending = handle.inFlight.get(structure.id);
  if (pending) return pending;
  const task = spawnStructure(scene, world, resourceManager, device, field, structure, model).then((entry) => {
    handle.nodes.set(structure.id, entry);
    return entry;
  });
  handle.inFlight.set(structure.id, task);
  try {
    return await task;
  } finally {
    handle.inFlight.delete(structure.id);
  }
}

async function spawnStructure(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield,
  structure: Colony['structures'][number],
  model: StructureModel
): Promise<StructureNode> {
  const loaded = await loadStructureModel(resourceManager, device, model);
  const bounds = { minY: loaded.parsed.min[1], maxY: loaded.parsed.max[1] };
  const pose = placeStructure(field, structure, model, bounds);
  const node = spawnMesh(scene, world, resourceManager, structure.id, loaded.mesh, loaded.material, {
    x: pose.x,
    y: pose.y,
    z: pose.z,
    yaw: pose.yaw,
    scale: [0, 0, 0],
  });
  applyMeshVisibility(world, node, false, false);
  return { node, scale: pose.scale, ...bounds };
}

function placeStructure(
  field: ValleyHeightfield,
  structure: Colony['structures'][number],
  model: StructureModel,
  bounds: { minY: number; maxY: number }
): ReturnType<typeof structurePlacement> {
  const { x, z } = structure.position;
  return structurePlacement(model, bounds, {
    x,
    y: sampleValleyHeight(field, x, z),
    z,
    yaw: structure.yaw ?? 0,
  });
}

function applyStructurePose(
  world: World,
  field: ValleyHeightfield,
  structure: Colony['structures'][number],
  model: StructureModel,
  entry: StructureNode
): void {
  const pose = placeStructure(field, structure, model, entry);
  applyPose(world, entry.node, { x: pose.x, y: pose.y, z: pose.z, yaw: pose.yaw });
}

function applyStructureScale(
  handle: DynamicStructureHandle,
  world: World,
  id: string,
  entry: StructureNode,
  scale: number,
  visible: boolean
): void {
  if (handle.applied.get(id) === scale) return;
  setScale(world, entry.node, scale);
  applyMeshVisibility(world, entry.node, visible, visible);
  handle.applied.set(id, scale);
}

function setScale(world: World, node: SceneNode, scale: number): void {
  const transform = world.getComponent(node.entityId, TransformComponent);
  if (!transform) return;
  transform.scale[0] = scale;
  transform.scale[1] = scale;
  transform.scale[2] = scale;
  transform.updateLocalTransform();
}
