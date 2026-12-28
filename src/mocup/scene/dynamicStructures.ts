import {
  Mesh,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type SceneNode,
  type World,
} from '@naanouff/w3dts-core';
import type { Colony } from '../../game/colony';
import { structureDef } from '../../game/model/structures';
import { parseHutGlb } from '../blockout/hutGlb';
import { hutMaterial } from '../blockout/materials';
import { fetchModelBuffer } from '../blockout/modelPrefetch';
import { hutModelForShelter, hutPlacement } from '../blockout/hutModels';
import { loadUploadedProp, propPlacement } from '../blockout/propModels';
import { spawnMesh } from '../blockout/spawn';
import { uploadGlbTexture } from '../blockout/uploadGlbTexture';
import { sampleValleyHeight, type ValleyHeightfield } from '../blockout/valleyHeight';

export type DynamicStructureHandle = {
  nodes: Map<string, { node: SceneNode; scale: number }>;
};

export function createDynamicStructures(): DynamicStructureHandle {
  return { nodes: new Map() };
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
      entry = await spawnStructure(scene, world, resourceManager, device, field, structure);
      handle.nodes.set(structure.id, entry);
    }
    const required = structureDef(structure.kind)?.constructible?.buildPoints ?? 1;
    const progress =
      structure.state === 'site' ? Math.min(1, Math.max(0.12, (structure.buildPoints ?? 0) / required)) : 1;
    setScale(world, entry.node, entry.scale * progress);
  }
  for (const [id, entry] of handle.nodes) {
    if (!keep.has(id)) setScale(world, entry.node, 0);
  }
}

async function spawnStructure(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield,
  structure: Colony['structures'][number]
): Promise<{ node: SceneNode; scale: number }> {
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
      scale: [pose.scale, pose.scale, pose.scale],
    });
    return { node, scale: pose.scale };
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
    scale: [pose.scale, pose.scale, pose.scale],
  });
  return { node, scale: pose.scale };
}

function setScale(world: World, node: SceneNode, scale: number): void {
  const transform = world.getComponent(node.entityId, TransformComponent);
  if (!transform) return;
  transform.scale[0] = scale;
  transform.scale[1] = scale;
  transform.scale[2] = scale;
  transform.updateLocalTransform();
}
