import {
  TransformComponent,
  type ResourceManager,
  type Scene,
  type SceneNode,
  type World,
} from '@naanouff/w3dts-core';
import { seasonForDay, type Season } from '../../game/clock';
import type { Colony } from '../../game/colony';
import type { ResourceNodeKind } from '../../game/model/resourceNodes';
import { createValleyResourceNodes } from '../../game/model/valleyNodesPreset';
import { loadUploadedProp, propPlacement } from '../blockout/propModels';
import { spawnMesh } from '../blockout/spawn';
import { sampleValleyHeight, type ValleyHeightfield } from '../blockout/valleyHeight';

type LoadedProp = Awaited<ReturnType<typeof loadUploadedProp>>;

export type ResourceNodeSceneHandle = {
  nodes: Map<string, { node: SceneNode; scale: number; kind: ResourceNodeKind; visual: string }>;
};

const NODE_MODELS: Record<
  ResourceNodeKind,
  { url: string; id: string; height: number; foliage?: 'tree' | 'bush' }
> = {
  broadleaf_tree: { url: '/models/r8-v1-arbre.glb', id: 'r8-v1', height: 3.2, foliage: 'tree' },
  fir_tree: { url: '/models/r8-v8-sapin.glb', id: 'r8-v8', height: 3.2, foliage: 'tree' },
  stone_boulder: { url: '/models/r8-r1-gros-bloc.glb', id: 'r8-r1', height: 0.9 },
  stone_outcrop: { url: '/models/r8-l3-rocher-rive.glb', id: 'r8-l3', height: 0.45 },
  berry_bush: { url: '/models/r8-v9-buisson-baies.glb', id: 'r8-v9', height: 0.74, foliage: 'bush' },
  mushroom_patch: { url: '/models/r8-v10-champignons.glb', id: 'r8-v10', height: 0.32 },
  wild_carrot: { url: '/models/r8-v11-carotte-sauvage.glb', id: 'r8-v11', height: 0.35 },
};

const EMPTY_BUSH = { url: '/models/r8-v2-buisson.glb', id: 'r8-v2', height: 0.74, foliage: 'bush' as const };
const WINTER_TREE = { url: '/models/r8-v12-arbre-hiver.glb', id: 'r8-v12', height: 3.2, foliage: 'tree' as const };

export async function spawnResourceNodes(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield
): Promise<ResourceNodeSceneHandle> {
  const handle: ResourceNodeSceneHandle = { nodes: new Map() };
  const cache = new Map<string, LoadedProp>();
  for (const instance of createValleyResourceNodes()) {
    await ensureNode(handle, cache, scene, world, resourceManager, device, field, instance, 'lateSummer');
  }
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
  const season = seasonForDay(colony.day);
  const cache = new Map<string, LoadedProp>();
  const present = new Set(colony.resourceNodes.map((node) => node.id));
  for (const instance of colony.resourceNodes) {
    await ensureNode(handle, cache, scene, world, resourceManager, device, field, instance, season);
    const entry = handle.nodes.get(instance.id);
    if (!entry) continue;
    setScale(world, entry.node, nodeVisible(instance.kind, instance.remaining, season) ? entry.scale : 0);
  }
  for (const [id, entry] of handle.nodes) {
    if (!present.has(id)) setScale(world, entry.node, 0);
  }
}

async function ensureNode(
  handle: ResourceNodeSceneHandle,
  cache: Map<string, LoadedProp>,
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield,
  instance: { id: string; kind: ResourceNodeKind; position: { x: number; z: number }; yaw: number; remaining: number },
  season: Season
): Promise<void> {
  const visual = visualModel(instance.kind, instance.remaining, season);
  const existing = handle.nodes.get(instance.id);
  if (existing && existing.visual === visual.url) return;
  if (existing) setScale(world, existing.node, 0);
  const loaded = await cachedProp(cache, resourceManager, device, visual);
  const pose = propPlacement({
    groundY: sampleValleyHeight(field, instance.position.x, instance.position.z),
    minY: loaded.parsed.min[1],
    maxY: loaded.parsed.max[1],
    targetHeight: visual.height,
    x: instance.position.x,
    z: instance.position.z,
    yaw: instance.yaw,
  });
  const node = spawnMesh(scene, world, resourceManager, `${instance.id}:${visual.id}`, loaded.mesh, loaded.material, {
    x: pose.x,
    y: pose.y,
    z: pose.z,
    yaw: pose.yaw,
    scale: [pose.scale, pose.scale, pose.scale],
  });
  handle.nodes.set(instance.id, { node, scale: pose.scale, kind: instance.kind, visual: visual.url });
}

function visualModel(kind: ResourceNodeKind, remaining: number, season: Season) {
  if (kind === 'broadleaf_tree' && season === 'winter') return WINTER_TREE;
  if (kind === 'berry_bush' && (remaining <= 0 || season === 'winter' || season === 'spring')) return EMPTY_BUSH;
  return NODE_MODELS[kind];
}

function nodeVisible(kind: ResourceNodeKind, remaining: number, season: Season): boolean {
  if (kind === 'mushroom_patch') return remaining > 0 && season === 'autumn';
  if (kind === 'berry_bush') return true;
  return remaining > 0;
}

async function cachedProp(
  cache: Map<string, LoadedProp>,
  resourceManager: ResourceManager,
  device: GPUDevice,
  model: { url: string; id: string; foliage?: 'tree' | 'bush' }
): Promise<LoadedProp> {
  const hit = cache.get(model.url);
  if (hit) return hit;
  const loaded = await loadUploadedProp(resourceManager, device, { id: model.id, url: model.url }, model.foliage);
  resourceManager.uploadMesh(loaded.mesh);
  cache.set(model.url, loaded);
  return loaded;
}

function setScale(world: World, node: SceneNode, scale: number): void {
  const transform = world.getComponent(node.entityId, TransformComponent);
  if (!transform) return;
  transform.scale[0] = scale;
  transform.scale[1] = scale;
  transform.scale[2] = scale;
  transform.updateLocalTransform();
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
