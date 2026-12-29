import {
  Mesh,
  TransformComponent,
  type Material,
  type ResourceManager,
  type Scene,
  type SceneNode,
  type World,
} from '@naanouff/w3dts-core';
import { constructionFillHeight, siteGhostPose } from '../../gameView/siteGhost';
import { parsePropGlb } from './hutGlb';
import { ghostMaterial, setConstructionGhostFill, setGhostDraftTint } from './materials';
import { applyMeshVisibility } from './meshVisibility';
import { fetchModelBuffer } from './modelPrefetch';
import { applyPose, spawnMesh } from './spawn';
import {
  modelledStructureKinds,
  structureModel,
  structurePlacement,
  type StructureModel,
} from './structureModels';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

type GhostProp = {
  node: SceneNode;
  scale: number;
  groundOffset: number;
  minYOffset: number;
  height: number;
  material: string;
  mesh: Mesh;
  gpuMaterial: Material;
};

type SiteGhost = { id: string; kind: string; progress: number; x: number; z: number; yaw: number };

export type CampGhostHandle = {
  drafts: Map<string, SceneNode>;
  siteGhosts: Map<string, SceneNode>;
  setSites: (sites: readonly SiteGhost[]) => void;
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
  const drafts = new Map<string, GhostProp>();
  const pools = new Map<string, GhostProp[]>();
  for (const kind of modelledStructureKinds()) {
    const model = structureModel(kind)!;
    const draft = await spawnGhost(scene, world, resourceManager, field, `${kind}DraftGhost`, model);
    drafts.set(kind, draft);
    pools.set(kind, [cloneGhost(scene, world, resourceManager, field, draft, `${kind}SiteGhost0`)]);
  }
  const siteGhosts = new Map<string, SceneNode>();

  const ghostAt = (pool: GhostProp[], kind: string, index: number): GhostProp => {
    while (pool.length <= index) {
      pool.push(
        cloneGhost(scene, world, resourceManager, field, pool[0]!, `${kind}SiteGhost${pool.length}`)
      );
    }
    return pool[index]!;
  };

  return {
    drafts: new Map([...drafts].map(([kind, ghost]) => [kind, ghost.node])),
    siteGhosts,
    setSites(sites) {
      for (const pool of pools.values()) {
        for (const ghost of pool) setGhostVisible(world, ghost, false);
      }
      siteGhosts.clear();
      const used = new Map<string, number>();
      for (const site of sites) {
        const pool = pools.get(site.kind);
        if (!pool) continue;
        const index = used.get(site.kind) ?? 0;
        used.set(site.kind, index + 1);
        const ghost = ghostAt(pool, site.kind, index);
        const pose = siteGhostPose(site.progress);
        syncSiteGhost(world, resourceManager, field, ghost, site, pose.fill, pose.ghostVisible);
        siteGhosts.set(site.id, ghost.node);
      }
    },
    setDraft(draft, draftField) {
      for (const [kind, ghost] of drafts) {
        syncDraftGhost(world, resourceManager, draftField, ghost, draft, kind);
      }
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

async function spawnGhost(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield,
  name: string,
  model: StructureModel
): Promise<GhostProp> {
  const parsed = parsePropGlb(await fetchModelBuffer(model.url));
  const mesh = new Mesh(parsed.vertices, parsed.indices, `${name}-mesh`);
  const material = ghostMaterial(resourceManager, name, [0.96, 0.88, 0.7], 0.46);
  const groundY = sampleValleyHeight(field, 0, 0);
  const pose = structurePlacement(
    model,
    { minY: parsed.min[1], maxY: parsed.max[1] },
    { x: 0, y: groundY, z: 0, yaw: 0 }
  );
  const node = spawnMesh(scene, world, resourceManager, name, mesh, material, {
    x: pose.x,
    y: pose.y,
    z: pose.z,
    yaw: pose.yaw,
    scale: [0, 0, 0],
  });
  applyMeshVisibility(world, node, false);
  return ghostProp(node, pose, groundY, parsed.min[1], parsed.max[1], name, mesh, material);
}

function cloneGhost(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield,
  template: GhostProp,
  name: string
): GhostProp {
  const material = ghostMaterial(resourceManager, name, [0.96, 0.88, 0.7], 0.46);
  const groundY = sampleValleyHeight(field, 0, 0);
  const node = spawnMesh(scene, world, resourceManager, name, template.mesh, material, {
    x: 0,
    y: groundY + template.groundOffset,
    z: 0,
    yaw: 0,
    scale: [0, 0, 0],
  });
  applyMeshVisibility(world, node, false);
  return {
    ...template,
    node,
    material: name,
    gpuMaterial: material,
  };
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
  material: string,
  mesh: Mesh,
  gpuMaterial: Material
): GhostProp {
  const groundOffset = pose.y - groundY;
  return {
    node,
    scale: pose.scale,
    groundOffset,
    minYOffset: groundOffset + localMinY * pose.scale,
    height: (localMaxY - localMinY) * pose.scale,
    material,
    mesh,
    gpuMaterial,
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
