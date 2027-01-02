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
import { standingHousing } from '../../game/colony';
import { landRadius } from '../../gameView/landRing';
import { outlinePasses, type OutlineSubject } from '../../gameView/selectionOutline';
import type { SelectionTarget } from '../../gameView/selection';
import { outfitSilhouette } from '../blockout/inhabitantOutfit';
import { foliageMaskMaterial, maskMaterial } from '../blockout/materials';
import { groundDiscMesh } from '../blockout/groundDisc';
import { applyPose } from '../blockout/spawn';
import type { ValleyHeightfield } from '../blockout/valleyHeight';
import type { CampGhostHandle } from '../blockout/campGhost';
import type { DynamicStructureHandle } from './dynamicStructures';
import {
  resolveResourceNodeOutline,
  type ResourceNodeOutlineResolved,
  type ResourceNodeSceneHandle,
} from './resourceNodeScene';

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
  ghosts?: Pick<CampGhostHandle, 'siteGhosts'>;
};

export type OutlineSpawn = {
  scene: Scene;
  world: World;
  resourceManager: ResourceManager;
  device: GPUDevice;
  field: ValleyHeightfield;
  ghosts?: Pick<CampGhostHandle, 'siteGhosts'>;
  dynamicStructures?: DynamicStructureHandle;
  /** Racine du squelette de chaque bête. */
  animals?: ReadonlyMap<string, number>;
  resourceNodes?: ResourceNodeSceneHandle;
};

export function spawnSelectionOutlines(spawn: OutlineSpawn): SelectionOutlineHandle {
  const proxies = new Map<string, OutlineProxy>();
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
    ghosts: spawn.ghosts,
  };
}

export function syncSelectionOutlines(
  world: World,
  handle: SelectionOutlineHandle,
  colony: Colony,
  bodies: ReadonlyMap<string, { entity: number }>,
  selected: SelectionTarget | null,
  hovered: SelectionTarget | null
): void {
  const passes = outlinePasses(colony, selected, hovered);
  const selectionNode =
    passes.selection?.kind === 'node' ? resolveNodeSubject(handle, colony, passes.selection.id) : null;
  const hoverNode =
    passes.hover?.kind === 'node' ? resolveNodeSubject(handle, colony, passes.hover.id) : null;

  const selectionKey =
    passes.selection?.kind === 'node'
      ? selectionNode?.key ?? null
      : passes.selection
        ? subjectKey(handle, colony, passes.selection, bodies)
        : null;
  const hoverKey =
    passes.hover?.kind === 'node'
      ? hoverNode?.key ?? null
      : passes.hover
        ? subjectKey(handle, colony, passes.hover, bodies)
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

function subjectKey(
  handle: SelectionOutlineHandle,
  colony: Colony,
  subject: OutlineSubject,
  bodies: ReadonlyMap<string, { entity: number }>
): string | null {
  if (subject.kind === 'agent') {
    const entity = bodies.get(subject.id)?.entity;
    if (entity === undefined || !handle.spawn) return null;
    const key = skinnedProxyKey(handle, `agent-entity:${entity}`, entity);
    if (key) showMesh(handle.spawn.world, handle.proxies.get(key), outfitSilhouette(handle.spawn.world, entity));
    return key;
  }
  if (subject.kind === 'animal') return skinnedProxyKey(handle, subject.id, handle.spawn?.animals?.get(subject.id));
  if (subject.kind === 'hut' || subject.kind === 'ghost' || subject.kind === 'building') {
    return landProxyKey(handle, colony, subject) ?? structureProxyKey(handle, structureNode(handle, colony, subject));
  }
  return subject.id;
}

/** Le contour d’un corps animé naît la première fois qu’on le montre. */
function skinnedProxyKey(handle: SelectionOutlineHandle, key: string, root: number | undefined): string | null {
  if (handle.proxies.has(key)) return key;
  if (!handle.spawn || root === undefined) return null;
  attachSkinnedProxy(handle.spawn, handle.proxies, key, root);
  return handle.proxies.has(key) ? key : null;
}

type StructureSubject = Extract<OutlineSubject, { kind: 'hut' | 'ghost' | 'building' }>;

function structureNode(
  handle: SelectionOutlineHandle,
  colony: Colony,
  subject: StructureSubject
): SceneNode | undefined {
  if (subject.kind === 'ghost') return handle.ghosts?.siteGhosts.get(subject.id);
  const id = structureIdOf(colony, subject);
  return id ? handle.dynamicStructures?.nodes.get(id)?.node : undefined;
}

function structureIdOf(colony: Colony, subject: StructureSubject): string | undefined {
  return subject.kind === 'hut' ? standingHousing(colony)[subject.index]?.id : subject.id;
}

/** Une terre défrichée n’a pas de modèle : son contour est le rond de sol qu’elle occupe. */
function landProxyKey(handle: SelectionOutlineHandle, colony: Colony, subject: StructureSubject): string | null {
  const land = colony.structures.find(({ id }) => id === structureIdOf(colony, subject));
  const radius = land ? landRadius(land.kind) : 0;
  if (!land || !radius || !handle.spawn) return null;
  const { x, z } = land.position;
  const key = `land:${x},${z},${radius}`;
  if (!handle.proxies.has(key)) {
    const { scene, world, resourceManager, field } = handle.spawn;
    const mesh = groundDiscMesh(field, { x, z, radius });
    resourceManager.uploadMesh(mesh);
    const proxy = (tag: 'hover' | 'selection'): SceneNode => {
      const name = `${tag}-${key}`;
      const node = new SceneNode(name, world, mesh, maskMaterial(resourceManager, name, tag));
      scene.add(node);
      hideNode(world, node);
      return node;
    };
    handle.proxies.set(key, { hover: proxy('hover'), selection: proxy('selection') });
  }
  return key;
}

function structureProxyKey(handle: SelectionOutlineHandle, node: SceneNode | undefined): string | null {
  if (!handle.spawn || !node) return null;
  const key = `structure-entity:${node.entityId}`;
  if (!handle.proxies.has(key)) attachMeshProxy(handle.spawn, handle.proxies, key, node.entityId);
  followMesh(handle.spawn.world, handle.proxies.get(key), node);
  return key;
}

/** Un cadre à peaux change de modèle quand il se vide : son contour suit. */
function followMesh(world: World, proxy: OutlineProxy | undefined, node: SceneNode): void {
  showMesh(world, proxy, world.getComponent(node.entityId, RenderableComponent)?.mesh);
}

function showMesh(world: World, proxy: OutlineProxy | undefined, mesh: Mesh | null | undefined): void {
  if (!proxy || !mesh) return;
  for (const outline of [proxy.hover, proxy.selection]) {
    const renderable = world.getComponent(outline.entityId, RenderableComponent);
    if (renderable) renderable.mesh = mesh;
  }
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
