import {
  HiddenComponent,
  HierarchyComponent,
  Mesh,
  RenderableComponent,
  SceneNode,
  SkinnedMeshComponent,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import type { Colony } from '../../game/colony';
import { JOBS } from '../../game/colony';
import { outlinePasses, type OutlineSubject } from '../../gameView/selectionOutline';
import type { SelectionTarget } from '../../gameView/selection';
import { foliageMaskMaterial, maskMaterial } from '../blockout/materials';
import { applyPose } from '../blockout/spawn';
import type { ValleyHeightfield } from '../blockout/valleyHeight';
import type { CampGhostHandle } from '../blockout/campGhost';
import type { DynamicStructureHandle } from './dynamicStructures';
import {
  resolveResourceNodeOutline,
  type ResourceNodeOutlineResolved,
  type ResourceNodeSceneHandle,
} from './resourceNodeScene';
import type { SelectionMarkHandle } from './selectionMark';

type OutlineProxy = {
  hover: SceneNode;
  selection: SceneNode;
};

export type SelectionOutlineHandle = {
  proxies: Map<string, OutlineProxy>;
  activeSelectionKey: string | null;
  activeHoverKey: string | null;
  nodeHover?: SceneNode;
  nodeSelection?: SceneNode;
  resourceNodes?: ResourceNodeSceneHandle;
  resourceManager?: ResourceManager;
  field?: ValleyHeightfield;
  spawn?: OutlineSpawn;
  dynamicStructures?: DynamicStructureHandle;
  ghosts?: CampGhostHandle;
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
  ghostHandle?: CampGhostHandle;
  dynamicStructures?: DynamicStructureHandle;
  posts: SelectionMarkHandle['posts'];
  inhabitants: readonly number[];
  resourceNodes?: ResourceNodeSceneHandle;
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

  const placeholderMesh = new Mesh(new Float32Array(0), new Uint32Array(0), 'NodeOutlineEmpty');
  const nodeHover = spawnReusableNodeProxy(spawn, placeholderMesh, 'Hover-resource-node', 'hover');
  const nodeSelection = spawnReusableNodeProxy(
    spawn,
    placeholderMesh,
    'Select-resource-node',
    'selection'
  );
  hideAll(spawn.world, proxies);
  return {
    proxies,
    activeSelectionKey: null,
    activeHoverKey: null,
    nodeHover,
    nodeSelection,
    resourceNodes: spawn.resourceNodes,
    resourceManager: spawn.resourceManager,
    field: spawn.field,
    spawn,
    dynamicStructures: spawn.dynamicStructures,
    ghosts: spawn.ghostHandle,
  };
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
  const selectionNode =
    passes.selection?.kind === 'node' ? resolveNodeSubject(handle, colony, passes.selection.id) : null;
  const hoverNode =
    passes.hover?.kind === 'node' ? resolveNodeSubject(handle, colony, passes.hover.id) : null;

  if (passes.selection) ensureSubjectProxy(world, handle, colony, passes.selection);
  if (passes.hover) ensureSubjectProxy(world, handle, colony, passes.hover);

  const selectionKey =
    passes.selection?.kind === 'node'
      ? selectionNode?.key ?? null
      : passes.selection
        ? subjectKey(passes.selection, inhabitantIds)
        : null;
  const hoverKey =
    passes.hover?.kind === 'node'
      ? hoverNode?.key ?? null
      : passes.hover
        ? subjectKey(passes.hover, inhabitantIds)
        : null;

  if (handle.activeSelectionKey === selectionKey && handle.activeHoverKey === hoverKey) return;

  hidePass(world, handle, handle.activeSelectionKey, 'selection');
  hidePass(world, handle, handle.activeHoverKey, 'hover');
  showKey(world, handle, selectionKey, 'selection', selectionNode);
  showKey(world, handle, hoverKey, 'hover', hoverNode);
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

function resolveNodeSubject(
  handle: SelectionOutlineHandle,
  colony: Colony,
  id: string
): ResourceNodeOutlineResolved | null {
  if (!handle.resourceNodes || !handle.field) return null;
  return resolveResourceNodeOutline(handle.resourceNodes, handle.field, colony, id);
}

function spawnReusableNodeProxy(
  spawn: OutlineSpawn,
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
  spawn.scene.add(node);
  hideNode(spawn.world, node);
  return node;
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
  pass: 'hover' | 'selection',
  nodeResolved: ResourceNodeOutlineResolved | null
): void {
  if (!key) return;
  if (key.startsWith('node:')) {
    showResourceNodeProxy(world, handle, pass, nodeResolved);
    return;
  }
  const proxy = handle.proxies.get(key);
  if (!proxy) return;
  showNode(world, pass === 'hover' ? proxy.hover : proxy.selection);
}

function showResourceNodeProxy(
  world: World,
  handle: SelectionOutlineHandle,
  pass: 'hover' | 'selection',
  resolved: ResourceNodeOutlineResolved | null
): void {
  const proxyNode = pass === 'hover' ? handle.nodeHover : handle.nodeSelection;
  if (!proxyNode || !resolved || !handle.resourceManager) return;
  const renderable = world.getComponent(proxyNode.entityId, RenderableComponent);
  if (!renderable) return;
  renderable.mesh = resolved.mesh;
  renderable.material = resolved.spec.foliage
    ? foliageMaskMaterial(
        handle.resourceManager,
        `NodeMask-${pass}-${resolved.spec.id}`,
        pass,
        resolved.spec.foliage,
        resolved.minY,
        resolved.height
      )
    : maskMaterial(handle.resourceManager, `NodeMask-${pass}-static`, pass);
  applyPose(world, proxyNode, {
    x: resolved.pose.x,
    y: resolved.pose.y,
    z: resolved.pose.z,
    yaw: resolved.pose.yaw,
    scale: [resolved.pose.scale, resolved.pose.scale, resolved.pose.scale],
  });
  showNode(world, proxyNode);
}

function hidePass(
  world: World,
  handle: SelectionOutlineHandle,
  key: string | null,
  pass: 'hover' | 'selection'
): void {
  if (!key) return;
  if (key.startsWith('node:')) {
    const proxyNode = pass === 'hover' ? handle.nodeHover : handle.nodeSelection;
    if (proxyNode) hideNode(world, proxyNode);
    return;
  }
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
  if (subject.kind === 'ghost') return subject.id;
  if (subject.kind === 'dryer' || subject.kind === 'warehouse') return subject.id;
  if (subject.kind === 'post') return `post:${subject.job}`;
  if (subject.kind === 'node') return subject.id;
  return subject.kind;
}

function ensureSubjectProxy(
  world: World,
  handle: SelectionOutlineHandle,
  colony: Colony,
  subject: OutlineSubject
): void {
  if (!handle.spawn) return;
  if (subject.kind === 'dryer' || subject.kind === 'warehouse') {
    if (handle.proxies.has(subject.id)) return;
    const dynamic = handle.dynamicStructures?.nodes.get(subject.id);
    const fallback = subject.kind === 'dryer' ? handle.spawn.dryer : undefined;
    const entity = dynamic?.node.entityId ?? fallback?.entityId;
    if (entity === undefined) return;
    attachMeshProxy(handle.spawn, handle.proxies, subject.id, entity);
    return;
  }
  if (subject.kind === 'ghost') {
    if (handle.proxies.has(subject.id)) return;
    const ghost = ghostNodeForSite(handle, colony, subject.id, subject.building);
    if (!ghost) return;
    attachMeshProxy(handle.spawn, handle.proxies, subject.id, ghost.entityId);
    return;
  }
  if (subject.kind === 'hut' && subject.index >= 2) {
    const hut = colony.structures.filter((structure) => structure.kind === 'hut' && structure.state === 'standing')[
      subject.index
    ];
    if (!hut || handle.proxies.has(`hut:${subject.index}`)) return;
    const dynamic = handle.dynamicStructures?.nodes.get(hut.id);
    if (!dynamic) return;
    attachMeshProxy(handle.spawn, handle.proxies, `hut:${subject.index}`, dynamic.node.entityId);
  }
}

function ghostNodeForSite(
  handle: SelectionOutlineHandle,
  colony: Colony,
  siteId: string,
  building: string
): SceneNode | undefined {
  const mapped = handle.ghosts?.siteGhosts.get(siteId);
  if (mapped) return mapped;
  const sites = colony.structures.filter((structure) => structure.state === 'site' && structure.kind === building);
  const index = sites.findIndex((structure) => structure.id === siteId);
  if (index < 0) return undefined;
  if (building === 'dryer') {
    return index === 0 ? handle.ghosts?.dryer ?? handle.spawn?.ghosts.dryer : undefined;
  }
  if (building === 'warehouse') {
    return index === 0 ? handle.ghosts?.warehouse ?? handle.spawn?.ghosts.warehouse : undefined;
  }
  if (index === 0) return handle.ghosts?.hut ?? handle.spawn?.ghosts.hut;
  return handle.ghosts?.siteHuts[index - 1];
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
