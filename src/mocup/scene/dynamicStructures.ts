import {
  Mesh,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type SceneNode,
  type World,
} from '@naanouff/w3dts-core';
import type { Colony } from '../../game/colony';
import { parseHutGlb } from '../blockout/hutGlb';
import { hutMaterial } from '../blockout/materials';
import { applyMeshVisibility } from '../blockout/meshVisibility';
import { fetchModelBuffer } from '../blockout/modelPrefetch';
import { hutModelForShelter, hutPlacement } from '../blockout/hutModels';
import { loadUploadedProp, propPlacement } from '../blockout/propModels';
import { applyPose, spawnMesh } from '../blockout/spawn';
import { uploadGlbTexture } from '../blockout/uploadGlbTexture';
import { sampleValleyHeight, type ValleyHeightfield } from '../blockout/valleyHeight';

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
};

export function createDynamicStructures(): DynamicStructureHandle {
  return { nodes: new Map(), inFlight: new Map(), applied: new Map() };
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
  const keep = new Set<string>();
  for (const structure of colony.structures) {
    if (structure.state !== 'standing' && structure.state !== 'site') continue;
    if (structure.kind === 'hut' && (structure.id === 'hut:0' || structure.id === 'hut:1')) continue;
    if (structure.kind !== 'hut' && structure.kind !== 'dryer' && structure.kind !== 'warehouse') continue;
    keep.add(structure.id);
    let entry = handle.nodes.get(structure.id);
    if (!entry) {
      entry = await ensureStructure(handle, scene, world, resourceManager, device, field, structure);
    }
    applyStructurePose(world, field, structure, entry);
    const standing = structure.state === 'standing';
    applyStructureScale(handle, world, structure.id, entry, standing ? entry.scale : 0, standing);
  }
  for (const [id, entry] of handle.nodes) {
    if (!keep.has(id)) applyStructureScale(handle, world, id, entry, 0, false);
  }
}

async function ensureStructure(
  handle: DynamicStructureHandle,
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield,
  structure: Colony['structures'][number]
): Promise<StructureNode> {
  const existing = handle.nodes.get(structure.id);
  if (existing) return existing;
  const pending = handle.inFlight.get(structure.id);
  if (pending) return pending;
  const task = spawnStructure(scene, world, resourceManager, device, field, structure).then((entry) => {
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
  structure: Colony['structures'][number]
): Promise<StructureNode> {
  if (structure.kind === 'hut') {
    const model = hutModelForShelter(2);
    const parsed = parseHutGlb(await fetchModelBuffer(model.url));
    const mesh = new Mesh(parsed.vertices, parsed.indices, `${structure.id}-hut`);
    const texture = await uploadGlbTexture(device, parsed.textureImage);
    const material = hutMaterial(resourceManager, structure.id, texture, parsed.doubleSided);
    const pose = hutPlacement({
      groundY: sampleValleyHeight(field, structure.position.x, structure.position.z),
      minY: parsed.min[1],
      maxY: parsed.max[1],
      x: structure.position.x,
      z: structure.position.z,
      yaw: structure.yaw ?? 0,
    });
    const node = spawnMesh(scene, world, resourceManager, structure.id, mesh, material, {
      x: pose.x,
      y: pose.y,
      z: pose.z,
      yaw: pose.yaw,
      scale: [0, 0, 0],
    });
    applyMeshVisibility(world, node, false, false);
    return { node, scale: pose.scale, minY: parsed.min[1], maxY: parsed.max[1] };
  }
  const prop =
    structure.kind === 'warehouse'
      ? { id: 'r8-s8', url: '/models/r8-s8-entrepot.glb', height: 2.8 }
      : { id: 'r8-s5', url: '/models/r8-s5-sechoir.glb', height: 1.6 };
  const loaded = await loadUploadedProp(resourceManager, device, { id: prop.id, url: prop.url });
  const pose = propPlacement({
    groundY: sampleValleyHeight(field, structure.position.x, structure.position.z),
    minY: loaded.parsed.min[1],
    maxY: loaded.parsed.max[1],
    targetHeight: prop.height,
    x: structure.position.x,
    z: structure.position.z,
    yaw: structure.yaw ?? 0,
  });
  const node = spawnMesh(scene, world, resourceManager, structure.id, loaded.mesh, loaded.material, {
    x: pose.x,
    y: pose.y,
    z: pose.z,
    yaw: pose.yaw,
    scale: [0, 0, 0],
  });
  applyMeshVisibility(world, node, false, false);
  return { node, scale: pose.scale, minY: loaded.parsed.min[1], maxY: loaded.parsed.max[1] };
}

function applyStructurePose(
  world: World,
  field: ValleyHeightfield,
  structure: Colony['structures'][number],
  entry: StructureNode
): void {
  const groundY = sampleValleyHeight(field, structure.position.x, structure.position.z);
  const pose =
    structure.kind === 'hut'
      ? hutPlacement({
          groundY,
          minY: entry.minY,
          maxY: entry.maxY,
          x: structure.position.x,
          z: structure.position.z,
          yaw: structure.yaw ?? 0,
        })
      : propPlacement({
          groundY,
          minY: entry.minY,
          maxY: entry.maxY,
          targetHeight: structure.kind === 'warehouse' ? 2.8 : 1.6,
          x: structure.position.x,
          z: structure.position.z,
          yaw: structure.yaw ?? 0,
        });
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
