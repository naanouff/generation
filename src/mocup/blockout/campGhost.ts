import {
  Mesh,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type SceneNode,
  type World,
} from '@naanouff/w3dts-core';
import { constructionFillHeight, siteGhostPose } from '../../gameView/siteGhost';
import type { BuildDraft } from '../../gameView/buildPlacement';
import { parseHutGlb, parsePropGlb } from './hutGlb';
import { ghostMaterial, setConstructionGhostFill, setGhostDraftTint } from './materials';
import { fetchModelBuffer } from './modelPrefetch';
import { hutModelForShelter, hutPlacement } from './hutModels';
import { propPlacement } from './propModels';
import { applyPose, spawnMesh } from './spawn';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

type GhostProp = {
  node: SceneNode;
  scale: number;
  groundOffset: number;
  height: number;
  material: string;
};

export type CampGhostHandle = {
  hut: SceneNode;
  dryer: SceneNode;
  warehouse: SceneNode;
  setSite: (
    site: { kind: string; progress: number; x: number; z: number; yaw: number } | null,
    hut: { node: SceneNode; scale: number } | undefined,
    dryer: { node: SceneNode; scale: number }
  ) => void;
  setDraft: (draft: (BuildDraft & { valid: boolean }) | null, field: ValleyHeightfield) => void;
};

export async function spawnCampGhosts(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield
): Promise<CampGhostHandle> {
  const hut = await spawnGhostHut(scene, world, resourceManager, field);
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

  return {
    hut: hut.node,
    dryer: dryer.node,
    warehouse: warehouse.node,
    setSite(site, _builtHut, _builtDryer) {
      const pose = siteGhostPose(site?.progress ?? null);
      const hutOn = pose.ghostVisible && site?.kind === 'hut';
      const dryerOn = pose.ghostVisible && site?.kind === 'dryer';
      const warehouseOn = pose.ghostVisible && site?.kind === 'warehouse';
      if (site) {
        placeGhost(world, field, hut, site, hutOn);
        placeGhost(world, field, dryer, site, dryerOn);
        placeGhost(world, field, warehouse, site, warehouseOn);
      } else {
        setGhostVisible(world, hut, false);
        setGhostVisible(world, dryer, false);
        setGhostVisible(world, warehouse, false);
      }
      if (hutOn) {
        setConstructionGhostFill(
          resourceManager,
          hut.material,
          constructionFillHeight(
            sampleValleyHeight(field, site.x, site.z) + hut.groundOffset,
            sampleValleyHeight(field, site.x, site.z) + hut.groundOffset + hut.height,
            pose.fill
          )
        );
      }
      if (dryerOn) {
        setConstructionGhostFill(
          resourceManager,
          dryer.material,
          constructionFillHeight(
            sampleValleyHeight(field, site.x, site.z) + dryer.groundOffset,
            sampleValleyHeight(field, site.x, site.z) + dryer.groundOffset + dryer.height,
            pose.fill
          )
        );
      }
      if (warehouseOn) {
        setConstructionGhostFill(
          resourceManager,
          warehouse.material,
          constructionFillHeight(
            sampleValleyHeight(field, site.x, site.z) + warehouse.groundOffset,
            sampleValleyHeight(field, site.x, site.z) + warehouse.groundOffset + warehouse.height,
            pose.fill
          )
        );
      }
    },
    setDraft(draft, draftField) {
      const hutOn = draft?.kind === 'hut';
      const dryerOn = draft?.kind === 'dryer';
      const warehouseOn = draft?.kind === 'warehouse';
      if (!draft) return;
      if (hutOn) placeGhost(world, draftField, hut, draft, true);
      if (dryerOn) placeGhost(world, draftField, dryer, draft, true);
      if (warehouseOn) placeGhost(world, draftField, warehouse, draft, true);
      if (hutOn) setGhostDraftTint(resourceManager, hut.material, draft.valid);
      if (dryerOn) setGhostDraftTint(resourceManager, dryer.material, draft.valid);
      if (warehouseOn) setGhostDraftTint(resourceManager, warehouse.material, draft.valid);
    },
  };
}

async function spawnGhostHut(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield
): Promise<GhostProp> {
  const model = hutModelForShelter(2);
  const parsed = parseHutGlb(await fetchModelBuffer(model.url));
  const mesh = new Mesh(parsed.vertices, parsed.indices, `${model.id}-ghost`);
  const material = ghostMaterial(resourceManager, 'HutGhost', [0.96, 0.88, 0.7], 0.46);
  const pose = hutPlacement({
    groundY: sampleValleyHeight(field, 0, 0),
    minY: parsed.min[1],
    maxY: parsed.max[1],
    x: 0,
    z: 0,
    yaw: 0,
  });
  const node = spawnMesh(scene, world, resourceManager, 'HutGhost', mesh, material, {
    x: pose.x,
    y: pose.y,
    z: pose.z,
    yaw: pose.yaw,
    scale: [0, 0, 0],
  });
  return ghostProp(node, pose, sampleValleyHeight(field, 0, 0), parsed.min[1], parsed.max[1], 'HutGhost');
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
  const pose = propPlacement({
    groundY: sampleValleyHeight(field, 0, 0),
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
  return ghostProp(node, pose, sampleValleyHeight(field, 0, 0), parsed.min[1], parsed.max[1], name);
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
}

function ghostProp(
  node: SceneNode,
  pose: { y: number; scale: number },
  groundY: number,
  localMinY: number,
  localMaxY: number,
  material: string
): GhostProp {
  return {
    node,
    scale: pose.scale,
    groundOffset: pose.y - groundY,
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
}
