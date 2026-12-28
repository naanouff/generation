import {
  Mesh,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type SceneNode,
  type World,
} from '@naanouff/w3dts-core';
import { constructionFillHeight, siteGhostPose } from '../../gameView/siteGhost';
import { parseHutGlb, parsePropGlb } from './hutGlb';
import { ghostMaterial, setConstructionGhostFill, setGhostDraftTint } from './materials';
import { applyMeshVisibility } from './meshVisibility';
import { fetchModelBuffer } from './modelPrefetch';
import { hutModelForShelter, hutPlacement } from './hutModels';
import { propPlacement } from './propModels';
import { applyPose, spawnMesh } from './spawn';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

type GhostProp = {
  node: SceneNode;
  scale: number;
  groundOffset: number;
  minYOffset: number;
  height: number;
  material: string;
};

export type CampGhostHandle = {
  hut: SceneNode;
  dryer: SceneNode;
  warehouse: SceneNode;
  draftHut: SceneNode;
  draftDryer: SceneNode;
  draftWarehouse: SceneNode;
  setSite: (
    site: { kind: string; progress: number; x: number; z: number; yaw: number } | null,
    hut: { node: SceneNode; scale: number } | undefined,
    dryer: { node: SceneNode; scale: number }
  ) => void;
  setDraft: (
    draft: { kind: string; x: number; z: number; yaw: number; valid: boolean } | null,
    field: ValleyHeightfield
  ) => void;
};

export async function spawnCampGhosts(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield
): Promise<CampGhostHandle> {
  const hut = await spawnGhostHut(scene, world, resourceManager, field, 'HutGhost');
  const dryer = await spawnGhostProp(scene, world, resourceManager, field, 'DryerGhost', '/models/r8-s5-sechoir.glb', 1.6);
  const warehouse = await spawnGhostProp(
    scene,
    world,
    resourceManager,
    field,
    'WarehouseGhost',
    '/models/r8-s8-entrepot.glb',
    2.8
  );
  const draftHut = await spawnGhostHut(scene, world, resourceManager, field, 'HutDraftGhost');
  const draftDryer = await spawnGhostProp(
    scene,
    world,
    resourceManager,
    field,
    'DryerDraftGhost',
    '/models/r8-s5-sechoir.glb',
    1.6
  );
  const draftWarehouse = await spawnGhostProp(
    scene,
    world,
    resourceManager,
    field,
    'WarehouseDraftGhost',
    '/models/r8-s8-entrepot.glb',
    2.8
  );

  return {
    hut: hut.node,
    dryer: dryer.node,
    warehouse: warehouse.node,
    draftHut: draftHut.node,
    draftDryer: draftDryer.node,
    draftWarehouse: draftWarehouse.node,
    setSite(site, _builtHut, _builtDryer) {
      const pose = siteGhostPose(site?.progress ?? null);
      syncSiteGhost(world, resourceManager, field, hut, site, pose.fill, pose.ghostVisible && site?.kind === 'hut');
      syncSiteGhost(world, resourceManager, field, dryer, site, pose.fill, pose.ghostVisible && site?.kind === 'dryer');
      syncSiteGhost(
        world,
        resourceManager,
        field,
        warehouse,
        site,
        pose.fill,
        pose.ghostVisible && site?.kind === 'warehouse'
      );
    },
    setDraft(draft, draftField) {
      syncDraftGhost(world, resourceManager, draftField, draftHut, draft, 'hut');
      syncDraftGhost(world, resourceManager, draftField, draftDryer, draft, 'dryer');
      syncDraftGhost(world, resourceManager, draftField, draftWarehouse, draft, 'warehouse');
    },
  };
}

function syncSiteGhost(
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield,
  ghost: GhostProp,
  site: { x: number; z: number; yaw: number } | null,
  fill: number,
  active: boolean
): void {
  if (!site || !active) {
    setGhostVisible(world, ghost, false);
    return;
  }
  placeGhost(world, field, ghost, site, true);
  const bottomY = sampleValleyHeight(field, site.x, site.z) + ghost.minYOffset;
  setGhostDraftTint(resourceManager, ghost.material, true);
  setConstructionGhostFill(
    resourceManager,
    ghost.material,
    constructionFillHeight(bottomY, bottomY + ghost.height, fill)
  );
}

function syncDraftGhost(
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield,
  ghost: GhostProp,
  draft: { kind: string; x: number; z: number; yaw: number; valid: boolean } | null,
  kind: string
): void {
  if (!draft || draft.kind !== kind) {
    setGhostVisible(world, ghost, false);
    return;
  }
  placeGhost(world, field, ghost, draft, true);
  setGhostDraftTint(resourceManager, ghost.material, draft.valid);
  setConstructionGhostFill(resourceManager, ghost.material, 999);
}

async function spawnGhostHut(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield,
  name: string
): Promise<GhostProp> {
  const model = hutModelForShelter(2);
  const parsed = parseHutGlb(await fetchModelBuffer(model.url));
  const mesh = new Mesh(parsed.vertices, parsed.indices, `${name}-mesh`);
  const material = ghostMaterial(resourceManager, name, [0.96, 0.88, 0.7], 0.46);
  const groundY = sampleValleyHeight(field, 0, 0);
  const pose = hutPlacement({
    groundY,
    minY: parsed.min[1],
    maxY: parsed.max[1],
    x: 0,
    z: 0,
    yaw: 0,
  });
  const node = spawnMesh(scene, world, resourceManager, name, mesh, material, {
    x: pose.x,
    y: pose.y,
    z: pose.z,
    yaw: pose.yaw,
    scale: [0, 0, 0],
  });
  applyMeshVisibility(world, node, false);
  return ghostProp(node, pose, groundY, parsed.min[1], parsed.max[1], name);
}

async function spawnGhostProp(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield,
  name: string,
  url: string,
  height: number
): Promise<GhostProp> {
  const parsed = parsePropGlb(await fetchModelBuffer(url));
  const mesh = new Mesh(parsed.vertices, parsed.indices, `${name}-mesh`);
  const material = ghostMaterial(resourceManager, name, [0.96, 0.88, 0.7], 0.46);
  const groundY = sampleValleyHeight(field, 0, 0);
  const pose = propPlacement({
    groundY,
    minY: parsed.min[1],
    maxY: parsed.max[1],
    targetHeight: height,
    x: 0,
    z: 0,
    yaw: 0,
  });
  const node = spawnMesh(scene, world, resourceManager, name, mesh, material, {
    x: pose.x,
    y: pose.y,
    z: pose.z,
    yaw: pose.yaw,
    scale: [0, 0, 0],
  });
  applyMeshVisibility(world, node, false);
  return ghostProp(node, pose, groundY, parsed.min[1], parsed.max[1], name);
}

function placeGhost(
  world: World,
  field: ValleyHeightfield,
  ghost: GhostProp,
  pose: { x: number; z: number; yaw: number },
  visible: boolean
): void {
  if (!visible) {
    setGhostVisible(world, ghost, false);
    return;
  }
  applyPose(world, ghost.node, {
    x: pose.x,
    y: sampleValleyHeight(field, pose.x, pose.z) + ghost.groundOffset,
    z: pose.z,
    yaw: pose.yaw,
    scale: [ghost.scale, ghost.scale, ghost.scale],
  });
  applyMeshVisibility(world, ghost.node, true, false);
}

function ghostProp(
  node: SceneNode,
  pose: { y: number; scale: number },
  groundY: number,
  localMinY: number,
  localMaxY: number,
  material: string
): GhostProp {
  const groundOffset = pose.y - groundY;
  return {
    node,
    scale: pose.scale,
    groundOffset,
    minYOffset: groundOffset + localMinY * pose.scale,
    height: (localMaxY - localMinY) * pose.scale,
    material,
  };
}

function setGhostVisible(world: World, ghost: GhostProp, visible: boolean): void {
  const transform = world.getComponent(ghost.node.entityId, TransformComponent);
  if (!transform) return;
  const scale = visible ? ghost.scale : 0;
  transform.scale[0] = scale;
  transform.scale[1] = scale;
  transform.scale[2] = scale;
  transform.updateLocalTransform();
  applyMeshVisibility(world, ghost.node, visible, false);
}
