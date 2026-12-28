import {
  HiddenComponent,
  HierarchyComponent,
  Mesh,
  RenderableComponent,
  SceneNode,
  SkinnedMeshComponent,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import type { Colony } from '../../game/colony';
import { JOBS } from '../../game/colony';
import { outlinePasses, type OutlineSubject } from '../../gameView/selectionOutline';
import type { SelectionTarget } from '../../gameView/selection';
import { createValleyResourceNodes } from '../../game/model/valleyNodesPreset';
import { maskMaterial } from '../blockout/materials';
import { sampleValleyHeight, type ValleyHeightfield } from '../blockout/valleyHeight';
import { createDiscMesh, type SelectionMarkHandle } from './selectionMark';

const PLOT_SCALE: [number, number, number] = [2.1, 0.08, 2.1];

type OutlineProxy = {
  hover: SceneNode;
  selection: SceneNode;
};

export type SelectionOutlineHandle = {
  proxies: Map<string, OutlineProxy>;
  activeSelectionKey: string | null;
  activeHoverKey: string | null;
};

export type OutlineSpawn = {
  scene: Scene;
  world: World;
  resourceManager: ResourceManager;
  device: GPUDevice;
  field: ValleyHeightfield;
  huts: ReadonlyArray<{ node: SceneNode }>;
  dryer: SceneNode;
  fire: SceneNode;
  ghosts: { hut: SceneNode; dryer: SceneNode; warehouse?: SceneNode };
  posts: SelectionMarkHandle['posts'];
  inhabitants: readonly number[];
};

export function spawnSelectionOutlines(spawn: OutlineSpawn): SelectionOutlineHandle {
  const proxies = new Map<string, OutlineProxy>();
  spawn.huts.forEach((hut, index) => {
    attachMeshProxy(spawn, proxies, `hut:${index}`, hut.node.entityId);
  });
  attachMeshProxy(spawn, proxies, 'dryer', spawn.dryer.entityId);
  attachMeshProxy(spawn, proxies, 'fire', spawn.fire.entityId);
  attachMeshProxy(spawn, proxies, 'ghost:hut', spawn.ghosts.hut.entityId);
  attachMeshProxy(spawn, proxies, 'ghost:dryer', spawn.ghosts.dryer.entityId);
  if (spawn.ghosts.warehouse) {
    attachMeshProxy(spawn, proxies, 'ghost:warehouse', spawn.ghosts.warehouse.entityId);
  }
  for (const job of JOBS) {
    attachMeshProxy(spawn, proxies, `post:${job}`, spawn.posts[job].entityId);
  }
  spawn.inhabitants.forEach((entity, index) => {
    attachSkinnedProxy(spawn, proxies, `agent-index:${index}`, entity);
  });
  const plotMesh = createDiscMesh();
  spawn.resourceManager.uploadMesh(plotMesh);
  const plotHover = maskMaterial(spawn.resourceManager, 'PlotHover', 'hover');
  const plotSelection = maskMaterial(spawn.resourceManager, 'PlotSelection', 'selection');
  for (const node of createValleyResourceNodes()) {
    spawnPlotProxy(
      spawn,
      proxies,
      node.id,
      node.position.x,
      node.position.z,
      plotMesh,
      plotHover,
      plotSelection
    );
  }
  hideAll(spawn.world, proxies);
  return { proxies, activeSelectionKey: null, activeHoverKey: null };
}

export function syncSelectionOutlines(
  world: World,
  handle: SelectionOutlineHandle,
  colony: Colony,
  inhabitantIds: readonly string[],
  selected: SelectionTarget | null,
  hovered: SelectionTarget | null
): void {
  const passes = outlinePasses(colony, selected, hovered);
  const selectionKey = passes.selection ? subjectKey(passes.selection, inhabitantIds) : null;
  const hoverKey = passes.hover ? subjectKey(passes.hover, inhabitantIds) : null;
  if (handle.activeSelectionKey === selectionKey && handle.activeHoverKey === hoverKey) return;

  hidePass(world, handle, handle.activeSelectionKey, 'selection');
  hidePass(world, handle, handle.activeHoverKey, 'hover');
  showKey(world, handle, selectionKey, 'selection');
  showKey(world, handle, hoverKey, 'hover');
  handle.activeSelectionKey = selectionKey;
  handle.activeHoverKey = hoverKey;
}

export function setOutlineProxyVisible(world: World, node: SceneNode, visible: boolean): void {
  const renderable = world.getComponent(node.entityId, RenderableComponent);
  if (renderable) {
    renderable.visible = visible;
    renderable.castShadow = false;
  }
  if (visible) {
    if (world.hasComponent(node.entityId, HiddenComponent)) {
      world.removeComponent(node.entityId, HiddenComponent);
    }
    return;
  }
  if (!world.hasComponent(node.entityId, HiddenComponent)) {
    world.addComponent(node.entityId, new HiddenComponent());
  }
}

function attachMeshProxy(
  spawn: OutlineSpawn,
  proxies: Map<string, OutlineProxy>,
  key: string,
  sourceEntity: number
): void {
  const source = spawn.world.getComponent(sourceEntity, RenderableComponent);
  if (!source) return;
  proxies.set(key, {
    hover: childProxy(spawn, sourceEntity, source.mesh, `Hover-${key}`, 'hover'),
    selection: childProxy(spawn, sourceEntity, source.mesh, `Select-${key}`, 'selection'),
  });
}

function attachSkinnedProxy(
  spawn: OutlineSpawn,
  proxies: Map<string, OutlineProxy>,
  key: string,
  rootEntity: number
): void {
  const meshEntity = findSkinnedMesh(spawn.world, rootEntity);
  if (meshEntity === null) return;
  const source = spawn.world.getComponent(meshEntity, RenderableComponent);
  const skin = spawn.world.getComponent(meshEntity, SkinnedMeshComponent);
  if (!source || !skin?.jointPaletteGpuBuffer) return;
  proxies.set(key, {
    hover: childSkinnedProxy(spawn, meshEntity, source.mesh, skin, `Hover-${key}`, 'hover'),
    selection: childSkinnedProxy(spawn, meshEntity, source.mesh, skin, `Select-${key}`, 'selection'),
  });
}

function spawnPlotProxy(
  spawn: OutlineSpawn,
  proxies: Map<string, OutlineProxy>,
  key: string,
  x: number,
  z: number,
  mesh: Mesh,
  hoverMaterial: ReturnType<typeof maskMaterial>,
  selectionMaterial: ReturnType<typeof maskMaterial>
): void {
  const y = sampleValleyHeight(spawn.field, x, z) + 0.05;
  proxies.set(key, {
    hover: plotNode(spawn, mesh, hoverMaterial, `Hover-${key}`, x, y, z),
    selection: plotNode(spawn, mesh, selectionMaterial, `Select-${key}`, x, y, z),
  });
}

function childProxy(
  spawn: OutlineSpawn,
  parentEntity: number,
  mesh: Mesh,
  name: string,
  tag: 'hover' | 'selection'
): SceneNode {
  const node = new SceneNode(
    name,
    spawn.world,
    mesh,
    maskMaterial(spawn.resourceManager, name, tag)
  );
  parentNode(spawn.world, parentEntity).add(node);
  hideNode(spawn.world, node);
  return node;
}

function childSkinnedProxy(
  spawn: OutlineSpawn,
  parentEntity: number,
  mesh: Mesh,
  skin: SkinnedMeshComponent,
  name: string,
  tag: 'hover' | 'selection'
): SceneNode {
  const clone = new SkinnedMeshComponent(skin.maxJoints, spawn.device);
  clone.jointEntities = [...skin.jointEntities];
  clone.inverseBindMatrices = skin.inverseBindMatrices;
  clone.jointCount = skin.jointCount;
  clone.skinGltfIndex = skin.skinGltfIndex;
  const material = maskMaterial(spawn.resourceManager, name, tag, {
    jointPaletteGpuBuffer: clone.jointPaletteGpuBuffer!,
  });
  const node = new SceneNode(name, spawn.world, mesh, material);
  parentNode(spawn.world, parentEntity).add(node);
  spawn.world.addComponent(node.entityId, clone);
  hideNode(spawn.world, node);
  return node;
}

function plotNode(
  spawn: OutlineSpawn,
  mesh: Mesh,
  material: ReturnType<typeof maskMaterial>,
  name: string,
  x: number,
  y: number,
  z: number
): SceneNode {
  const node = new SceneNode(name, spawn.world, mesh, material);
  spawn.scene.add(node);
  const transform = spawn.world.getComponent(node.entityId, TransformComponent);
  if (transform) {
    transform.position[0] = x;
    transform.position[1] = y;
    transform.position[2] = z;
    transform.scale[0] = PLOT_SCALE[0];
    transform.scale[1] = PLOT_SCALE[1];
    transform.scale[2] = PLOT_SCALE[2];
    transform.updateLocalTransform();
  }
  hideNode(spawn.world, node);
  return node;
}

function parentNode(world: World, entity: number): SceneNode {
  return new SceneNode(undefined, world, undefined, undefined, undefined, entity);
}

function findSkinnedMesh(world: World, root: number): number | null {
  const stack = [root];
  while (stack.length > 0) {
    const entity = stack.pop()!;
    if (world.hasComponent(entity, SkinnedMeshComponent) && world.hasComponent(entity, RenderableComponent)) {
      return entity;
    }
    const hierarchy = world.getComponent(entity, HierarchyComponent);
    if (hierarchy) stack.push(...hierarchy.children);
  }
  return null;
}

function showKey(
  world: World,
  handle: SelectionOutlineHandle,
  key: string | null,
  pass: 'hover' | 'selection'
): void {
  if (!key) return;
  const proxy = handle.proxies.get(key);
  if (!proxy) return;
  showNode(world, pass === 'hover' ? proxy.hover : proxy.selection);
}

function hidePass(
  world: World,
  handle: SelectionOutlineHandle,
  key: string | null,
  pass: 'hover' | 'selection'
): void {
  if (!key) return;
  const proxy = handle.proxies.get(key);
  if (!proxy) return;
  hideNode(world, pass === 'hover' ? proxy.hover : proxy.selection);
}

function subjectKey(subject: OutlineSubject, inhabitantIds: readonly string[]): string | null {
  if (subject.kind === 'agent') {
    const index = inhabitantIds.indexOf(subject.id);
    return index >= 0 ? `agent-index:${index}` : null;
  }
  if (subject.kind === 'hut') return `hut:${subject.index}`;
  if (subject.kind === 'ghost') return `ghost:${subject.building}`;
  if (subject.kind === 'post') return `post:${subject.job}`;
  if (subject.kind === 'node') return subject.id;
  return subject.kind;
}

function hideAll(world: World, proxies: Map<string, OutlineProxy>): void {
  for (const proxy of proxies.values()) {
    hideNode(world, proxy.hover);
    hideNode(world, proxy.selection);
  }
}

function hideNode(world: World, node: SceneNode): void {
  setOutlineProxyVisible(world, node, false);
}

function showNode(world: World, node: SceneNode): void {
  setOutlineProxyVisible(world, node, true);
}
