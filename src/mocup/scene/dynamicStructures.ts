import {
  RenderableComponent,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type SceneNode,
  type World,
} from '@naanouff/w3dts-core';
import { stocksOf, type Colony } from '../../game/colony';
import { bareSoilOf } from '../../gameView/landRing';
import { setBareSoil, setGrassFreeSpots } from '../blockout/groundWear';
import { applyMeshVisibility } from '../blockout/meshVisibility';
import { applyPose, spawnMesh } from '../blockout/spawn';
import { loadUploadedProp } from '../blockout/propModels';
import { isStockPile, STOCK_PILE_RADIUS } from '../blockout/stockLayout';
import {
  loadStructureModel,
  stockedModel,
  structureModel,
  structurePlacement,
  structurePropPose,
  type StructureModel,
} from '../blockout/structureModels';
import { sampleValleyHeight, type ValleyHeightfield } from '../blockout/valleyHeight';
import { createGiftReveal, type GiftReveal } from './giftReveal';
import { woodAtWorkSpots } from './stockPiles';

type StructureNode = {
  node: SceneNode;
  /** Les objets posés dessus : ils bougent et grandissent avec lui. */
  props: SceneNode[];
  scale: number;
  minY: number;
  maxY: number;
  /** Le modèle montré : un cadre à peaux se vide et se remplit. */
  url: string;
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
    ...woodAtWorkSpots(colony.structures),
    ...colony.structures.flatMap(({ kind, state, position }) => {
      if (state !== 'standing') return [];
      const radius = isStockPile(kind) ? STOCK_PILE_RADIUS[kind] : structureModel(kind)?.grassFreeRadius;
      return radius ? [{ x: position.x, z: position.z, radius }] : [];
    }),
  ]);
  const stocks = stocksOf(colony);
  const keep = new Set<string>();
  for (const structure of colony.structures) {
    if (structure.state !== 'standing' && structure.state !== 'site') continue;
    const known = structureModel(structure.kind);
    if (!known) continue;
    const model = stockedModel(known, stocks);
    keep.add(structure.id);
    let entry = handle.nodes.get(structure.id);
    if (!entry) {
      entry = await ensureStructure(handle, scene, world, resourceManager, device, field, structure, model);
    }
    if (entry.url !== model.url) await showModel(world, resourceManager, device, entry, model);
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
  const [loaded, ...laid] = await Promise.all([
    loadStructureModel(resourceManager, device, model),
    ...(model.props ?? []).map((prop) => loadUploadedProp(resourceManager, device, prop)),
  ]);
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
  const props = laid.map(({ mesh, material }, index) => {
    const prop = model.props![index]!;
    const at = structurePropPose(prop, pose.scale, bounds.minY);
    const laidNode = spawnMesh(scene, world, resourceManager, `${structure.id}-${prop.id}`, mesh, material, at);
    node.add(laidNode);
    applyMeshVisibility(world, laidNode, false, false);
    return laidNode;
  });
  return { node, props, scale: pose.scale, ...bounds, url: model.url };
}

async function showModel(
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  entry: StructureNode,
  model: StructureModel
): Promise<void> {
  const { mesh, material } = await loadStructureModel(resourceManager, device, model);
  const renderable = world.getComponent(entry.node.entityId, RenderableComponent);
  if (!renderable) return;
  resourceManager.uploadMesh(mesh);
  renderable.mesh = mesh;
  renderable.material = material;
  entry.url = model.url;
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
  for (const node of [entry.node, ...entry.props]) applyMeshVisibility(world, node, visible, visible);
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
