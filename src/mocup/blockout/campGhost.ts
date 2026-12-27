import {
  Mesh,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type SceneNode,
  type World,
} from '@naanouff/w3dts-core';
import { CAMP } from '../layout';
import { DRYER_SITE } from '../../gameView/jobPosts';
import { constructionFillHeight, siteGhostPose } from '../../gameView/siteGhost';
import { parseHutGlb, parsePropGlb } from './hutGlb';
import { ghostMaterial, setConstructionGhostFill } from './materials';
import { fetchModelBuffer } from './modelPrefetch';
import { hutModelForShelter, hutPlacement } from './hutModels';
import { propPlacement } from './propModels';
import { spawnMesh } from './spawn';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

type GhostProp = {
  node: SceneNode;
  scale: number;
  minY: number;
  maxY: number;
  material: string;
};

export type CampGhostHandle = {
  hut: SceneNode;
  dryer: SceneNode;
  setSite: (
    site: { kind: 'hut' | 'dryer'; progress: number } | null,
    hut: { node: SceneNode; scale: number } | undefined,
    dryer: { node: SceneNode; scale: number }
  ) => void;
};

export async function spawnCampGhosts(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield
): Promise<CampGhostHandle> {
  const hut = await spawnGhostHut(scene, world, resourceManager, field);
  const dryer = await spawnGhostDryer(scene, world, resourceManager, field);

  return {
    hut: hut.node,
    dryer: dryer.node,
    setSite(site, _builtHut, _builtDryer) {
      const pose = siteGhostPose(site?.progress ?? null);
      const hutOn = pose.ghostVisible && site?.kind === 'hut';
      const dryerOn = pose.ghostVisible && site?.kind === 'dryer';
      setGhostVisible(world, hut, hutOn);
      setGhostVisible(world, dryer, dryerOn);
      if (hutOn) {
        setConstructionGhostFill(
          resourceManager,
          hut.material,
          constructionFillHeight(hut.minY, hut.maxY, pose.fill)
        );
      }
      if (dryerOn) {
        setConstructionGhostFill(
          resourceManager,
          dryer.material,
          constructionFillHeight(dryer.minY, dryer.maxY, pose.fill)
        );
      }
    },
  };
}

async function spawnGhostHut(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield
): Promise<GhostProp> {
  const shelter = CAMP.shelters[2]!;
  const model = hutModelForShelter(2);
  const parsed = parseHutGlb(await fetchModelBuffer(model.url));
  const mesh = new Mesh(parsed.vertices, parsed.indices, `${model.id}-ghost`);
  const material = ghostMaterial(resourceManager, 'HutGhost', [0.96, 0.88, 0.7], 0.46);
  const pose = hutPlacement({
    groundY: sampleValleyHeight(field, shelter.x, shelter.z),
    minY: parsed.min[1],
    maxY: parsed.max[1],
    x: shelter.x,
    z: shelter.z,
    yaw: shelter.yaw,
  });
  const node = spawnMesh(scene, world, resourceManager, 'HutGhost', mesh, material, {
    x: pose.x,
    y: pose.y,
    z: pose.z,
    yaw: pose.yaw,
    scale: [0, 0, 0],
  });
  return ghostProp(node, pose, parsed.min[1], parsed.max[1], 'HutGhost');
}

async function spawnGhostDryer(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield
): Promise<GhostProp> {
  const parsed = parsePropGlb(await fetchModelBuffer('/models/r8-s5-sechoir.glb'));
  const mesh = new Mesh(parsed.vertices, parsed.indices, 'r8-s5-ghost');
  const material = ghostMaterial(resourceManager, 'DryerGhost', [0.96, 0.88, 0.7], 0.46);
  const pose = propPlacement({
    groundY: sampleValleyHeight(field, DRYER_SITE.x, DRYER_SITE.z),
    minY: parsed.min[1],
    maxY: parsed.max[1],
    targetHeight: 1.6,
    x: DRYER_SITE.x,
    z: DRYER_SITE.z,
    yaw: 0.4,
  });
  const node = spawnMesh(scene, world, resourceManager, 'DryerGhost', mesh, material, {
    x: pose.x,
    y: pose.y,
    z: pose.z,
    yaw: pose.yaw,
    scale: [0, 0, 0],
  });
  return ghostProp(node, pose, parsed.min[1], parsed.max[1], 'DryerGhost');
}

function ghostProp(
  node: SceneNode,
  pose: { y: number; scale: number },
  localMinY: number,
  localMaxY: number,
  material: string
): GhostProp {
  return {
    node,
    scale: pose.scale,
    minY: pose.y + localMinY * pose.scale,
    maxY: pose.y + localMaxY * pose.scale,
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
