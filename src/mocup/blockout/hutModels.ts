import {
  Mesh,
  type ResourceManager,
  type Scene,
  type SceneNode,
  type World,
} from '@naanouff/w3dts-core';
import { CAMP } from '../layout';
import { hutMaterial } from './materials';
import { parseHutGlb, type HutGlbMesh } from './hutGlb';
import { spawnMesh } from './spawn';
import { fetchModelBuffer } from './modelPrefetch';
import { uploadGlbTexture } from './uploadGlbTexture';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export const HUT_WORLD_HEIGHT = 2.6;
export const HUT_GROUND_SINK = 0.08;

export type HutModelRef = {
  id: 'r8-h1' | 'r8-h2' | 'r8-h3';
  url: string;
};

const HUT_MODELS: readonly HutModelRef[] = [
  { id: 'r8-h1', url: '/models/r8-h1-hutte-gauche.glb' },
  { id: 'r8-h3', url: '/models/r8-h3-hutte-droite.glb' },
  { id: 'r8-h2', url: '/models/r8-h2-hutte-fond.glb' },
];

export function hutModelForShelter(index: number): HutModelRef {
  const model = HUT_MODELS[index];
  if (!model) {
    throw new Error('Aucun modèle de hutte pour cet abri.');
  }
  return model;
}

export function hutPlacement(input: {
  groundY: number;
  minY: number;
  maxY: number;
  x: number;
  z: number;
  yaw: number;
}): { x: number; y: number; z: number; yaw: number; scale: number } {
  const height = Math.max(input.maxY - input.minY, 1e-5);
  const scale = HUT_WORLD_HEIGHT / height;
  return {
    x: input.x,
    y: input.groundY - input.minY * scale - HUT_GROUND_SINK,
    z: input.z,
    yaw: input.yaw,
    scale,
  };
}

export async function spawnCampHuts(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield
): Promise<Array<{ node: SceneNode; scale: number }>> {
  const huts: Array<{ node: SceneNode; scale: number }> = [];
  for (const [index, shelter] of CAMP.shelters.slice(0, 2).entries()) {
    const model = hutModelForShelter(index);
    const parsed = await loadHutModel(model.url);
    const mesh = new Mesh(parsed.vertices, parsed.indices, model.id);
    const texture = await uploadGlbTexture(device, parsed.textureImage);
    const material = hutMaterial(resourceManager, model.id, texture, parsed.doubleSided);
    const groundY = sampleValleyHeight(field, shelter.x, shelter.z);
    const pose = hutPlacement({
      groundY,
      minY: parsed.min[1],
      maxY: parsed.max[1],
      x: shelter.x,
      z: shelter.z,
      yaw: shelter.yaw,
    });
    const node = spawnMesh(scene, world, resourceManager, `Hut${index}`, mesh, material, {
      x: pose.x,
      y: pose.y,
      z: pose.z,
      yaw: pose.yaw,
      scale: [pose.scale, pose.scale, pose.scale],
    });
    huts.push({ node, scale: pose.scale });
  }
  return huts;
}

async function loadHutModel(url: string): Promise<HutGlbMesh> {
  return parseHutGlb(await fetchModelBuffer(url));
}

