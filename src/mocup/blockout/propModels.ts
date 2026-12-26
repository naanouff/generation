import {
  Mesh,
  TextureLoader,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { CAMP, ROCKS, TREES } from '../layout';
import { parsePropGlb, type HutGlbMesh } from './hutGlb';
import { foliageMaterial, lilyMaterial, propMaterial, type FoliageKind } from './materials';
import { spawnMesh } from './spawn';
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

const TREE_MODEL: PropModelRef = { id: 'r8-v1', url: '/models/r8-v1-arbre.glb' };
const ROCK_MODEL: PropModelRef = { id: 'r8-r1', url: '/models/r8-r1-gros-bloc.glb' };
const TREE_HEIGHT = 3.2;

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
  ];
}

export function treeModel(): PropModelRef {
  return TREE_MODEL;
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
): Promise<void> {
  for (const prop of campPropModels()) {
    await spawnLoadedProp(scene, world, resourceManager, device, field, prop, prop.id);
  }
}

export async function spawnTreesAndRocks(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield
): Promise<void> {
  const tree = await loadUploadedProp(resourceManager, device, TREE_MODEL, 'tree');
  TREES.forEach((item, index) => {
    const groundY = sampleValleyHeight(field, item.x, item.z);
    const pose = propPlacement({
      groundY,
      minY: tree.parsed.min[1],
      maxY: tree.parsed.max[1],
      targetHeight: TREE_HEIGHT * item.scale,
      x: item.x,
      z: item.z,
      yaw: index * 0.7,
    });
    spawnMesh(scene, world, resourceManager, `Tree${index}`, tree.mesh, tree.material, {
      x: pose.x,
      y: pose.y,
      z: pose.z,
      yaw: pose.yaw,
      scale: [pose.scale, pose.scale, pose.scale],
    });
  });

  const rock = await loadUploadedProp(resourceManager, device, ROCK_MODEL);
  const rockWidth = Math.max(rock.parsed.max[0] - rock.parsed.min[0], 1e-5);
  const rockHeight = Math.max(rock.parsed.max[1] - rock.parsed.min[1], 1e-5);
  ROCKS.forEach((item, index) => {
    const groundY = sampleValleyHeight(field, item.x, item.z);
    const targetWidth = Math.max(item.sx, item.sz);
    const pose = propPlacement({
      groundY,
      minY: rock.parsed.min[1],
      maxY: rock.parsed.max[1],
      targetHeight: targetWidth * (rockHeight / rockWidth),
      x: item.x,
      z: item.z,
      yaw: index * 0.9,
    });
    spawnMesh(scene, world, resourceManager, `Rock${index}`, rock.mesh, rock.material, {
      x: pose.x,
      y: pose.y,
      z: pose.z,
      yaw: pose.yaw,
      scale: [pose.scale, pose.scale, pose.scale],
    });
  });
}

async function spawnLoadedProp(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield,
  prop: CampPropPlacement,
  name: string
): Promise<void> {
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
  spawnMesh(scene, world, resourceManager, name, loaded.mesh, loaded.material, {
    x: pose.x,
    y: pose.y,
    z: pose.z,
    yaw: pose.yaw,
    scale: [pose.scale, pose.scale, pose.scale],
  });
}

export async function loadUploadedProp(
  resourceManager: ResourceManager,
  device: GPUDevice,
  model: PropModelRef,
  foliage?: FoliageKind,
  surface?: 'lily'
): Promise<{ parsed: HutGlbMesh; mesh: Mesh; material: ReturnType<typeof propMaterial> }> {
  const parsed = await loadPropModel(model.url);
  const mesh = new Mesh(parsed.vertices, parsed.indices, model.id);
  const texture = await uploadPropTexture(device, parsed);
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
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Le modèle ${url} est introuvable.`);
  }
  return parsePropGlb(await response.arrayBuffer());
}

async function uploadPropTexture(device: GPUDevice, parsed: HutGlbMesh): Promise<GPUTexture> {
  const png = parsed.texturePng;
  const copy = new Uint8Array(png.byteLength);
  copy.set(png);
  const bitmap = await createImageBitmap(new Blob([copy], { type: 'image/png' }));
  const uploaded = TextureLoader.fromImageBitmap(device, bitmap, { flipY: false });
  bitmap.close();
  return uploaded.texture;
}
