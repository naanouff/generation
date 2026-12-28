import {
  Mesh,
  type ResourceManager,
  type Scene,
  type SceneNode,
  type World,
} from '@naanouff/w3dts-core';
import type { Season } from '../../game/clock';
import { CAMP, type TreeKind } from '../layout';
import { parsePropGlb, type HutGlbMesh } from './hutGlb';
import { foliageMaterial, lilyMaterial, propMaterial, type FoliageKind } from './materials';
import { fetchModelBuffer } from './modelPrefetch';
import { spawnMesh } from './spawn';
import { uploadGlbTexture } from './uploadGlbTexture';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export const PROP_GROUND_SINK = 0.04;

export type PropModelRef = {
  id: string;
  url: string;
};

export type CampPropPlacement = PropModelRef & {
  x: number;
  z: number;
  yaw: number;
  targetHeight: number;
};

const TREE_MODELS: Record<TreeKind, PropModelRef> = {
  broadleaf: { id: 'r8-v1', url: '/models/r8-v1-arbre.glb' },
  fir: { id: 'r8-v8', url: '/models/r8-v8-sapin.glb' },
};
const WINTER_TREE: PropModelRef = { id: 'r8-v12', url: '/models/r8-v12-arbre-hiver.glb' };
const ROCK_MODEL: PropModelRef = { id: 'r8-r1', url: '/models/r8-r1-gros-bloc.glb' };

export function campPropModels(): CampPropPlacement[] {
  return [
    {
      id: 'r8-f1',
      url: '/models/r8-f1-foyer.glb',
      x: CAMP.fire.x,
      z: CAMP.fire.z,
      yaw: 0,
      targetHeight: 0.48,
    },
    {
      id: 'r8-s2',
      url: '/models/r8-s2-tas-buches.glb',
      x: CAMP.woodStock.x,
      z: CAMP.woodStock.z,
      yaw: 1.2,
      targetHeight: 1,
    },
    {
      id: 'r8-s4',
      url: '/models/r8-s4-paniers.glb',
      x: CAMP.foodStock.x,
      z: CAMP.foodStock.z,
      yaw: 0.3,
      targetHeight: 0.5,
    },
    {
      id: 'r8-s7',
      url: '/models/r8-s7-pierre-taille.glb',
      x: CAMP.stoneStock.x,
      z: CAMP.stoneStock.z,
      yaw: 0.6,
      targetHeight: 0.55,
    },
  ];
}

export function treeModel(kind: TreeKind = 'broadleaf', season?: Season): PropModelRef {
  if (kind === 'broadleaf' && season === 'winter') return WINTER_TREE;
  return TREE_MODELS[kind];
}

export function rockModel(): PropModelRef {
  return ROCK_MODEL;
}

export function propPlacement(input: {
  groundY: number;
  minY: number;
  maxY: number;
  targetHeight: number;
  x: number;
  z: number;
  yaw: number;
}): { x: number; y: number; z: number; yaw: number; scale: number } {
  const height = Math.max(input.maxY - input.minY, 1e-5);
  const scale = input.targetHeight / height;
  return {
    x: input.x,
    y: input.groundY - input.minY * scale - PROP_GROUND_SINK,
    z: input.z,
    yaw: input.yaw,
    scale,
  };
}

export async function spawnCampProps(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield
): Promise<Record<string, { node: SceneNode; scale: number }>> {
  const spawned: Record<string, { node: SceneNode; scale: number }> = {};
  for (const prop of campPropModels()) {
    spawned[prop.id] = await spawnLoadedProp(scene, world, resourceManager, device, field, prop, prop.id);
  }
  return spawned;
}

export async function spawnCampDryer(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield,
  site: { x: number; z: number }
): Promise<{ node: SceneNode; scale: number }> {
  return spawnLoadedProp(
    scene,
    world,
    resourceManager,
    device,
    field,
    {
      id: 'r8-s5',
      url: '/models/r8-s5-sechoir.glb',
      x: site.x,
      z: site.z,
      yaw: 0.4,
      targetHeight: 1.6,
    },
    'Dryer'
  );
}

async function spawnLoadedProp(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield,
  prop: CampPropPlacement,
  name: string
): Promise<{ node: SceneNode; scale: number }> {
  const loaded = await loadUploadedProp(resourceManager, device, prop);
  const groundY = sampleValleyHeight(field, prop.x, prop.z);
  const pose = propPlacement({
    groundY,
    minY: loaded.parsed.min[1],
    maxY: loaded.parsed.max[1],
    targetHeight: prop.targetHeight,
    x: prop.x,
    z: prop.z,
    yaw: prop.yaw,
  });
  const node = spawnMesh(scene, world, resourceManager, name, loaded.mesh, loaded.material, {
    x: pose.x,
    y: pose.y,
    z: pose.z,
    yaw: pose.yaw,
    scale: [pose.scale, pose.scale, pose.scale],
  });
  return { node, scale: pose.scale };
}

const uploadedProps = new Map<
  string,
  Promise<{ parsed: HutGlbMesh; mesh: Mesh; material: ReturnType<typeof propMaterial> }>
>();

export function resetUploadedPropCache(): void {
  uploadedProps.clear();
}

export async function loadUploadedProp(
  resourceManager: ResourceManager,
  device: GPUDevice,
  model: PropModelRef,
  foliage?: FoliageKind,
  surface?: 'lily'
): Promise<{ parsed: HutGlbMesh; mesh: Mesh; material: ReturnType<typeof propMaterial> }> {
  const key = `${model.url}|${foliage ?? ''}|${surface ?? ''}`;
  const cached = uploadedProps.get(key);
  if (cached) return cached;
  const pending = uploadProp(resourceManager, device, model, foliage, surface);
  uploadedProps.set(key, pending);
  try {
    return await pending;
  } catch (error) {
    uploadedProps.delete(key);
    throw error;
  }
}

async function uploadProp(
  resourceManager: ResourceManager,
  device: GPUDevice,
  model: PropModelRef,
  foliage?: FoliageKind,
  surface?: 'lily'
): Promise<{ parsed: HutGlbMesh; mesh: Mesh; material: ReturnType<typeof propMaterial> }> {
  const parsed = await loadPropModel(model.url);
  const mesh = new Mesh(parsed.vertices, parsed.indices, model.id);
  const texture = await uploadGlbTexture(device, parsed.textureImage);
  const material =
    surface === 'lily'
      ? lilyMaterial(resourceManager, `${model.id}-water`, texture, parsed.doubleSided)
      : foliage
        ? foliageMaterial(
            resourceManager,
            `${model.id}-wind`,
            texture,
            parsed.doubleSided,
            foliage,
            parsed.min[1],
            Math.max(parsed.max[1] - parsed.min[1], 1e-5)
          )
        : propMaterial(resourceManager, model.id, texture, parsed.doubleSided);
  return { parsed, mesh, material };
}

async function loadPropModel(url: string): Promise<HutGlbMesh> {
  return parsePropGlb(await fetchModelBuffer(url));
}

