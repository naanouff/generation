import {
  Mesh,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { matteMaterial } from './materials';
import { spawnMesh } from './spawn';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export type CampSiteHandle = {
  setProgress: (progress: number | null) => void;
};

export function spawnCampSiteMarker(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield
): CampSiteMarker {
  const mesh = createSiteMesh();
  const material = matteMaterial(resourceManager, 'CampSiteMarker', [0.72, 0.48, 0.22]);
  const node = spawnMesh(scene, world, resourceManager, 'CampSite', mesh, material, {
    x: 0,
    y: 0,
    z: 0,
    scale: [0, 0, 0],
  });

  const marker: CampSiteMarker = {
    setProgress(progress) {
      const transform = world.getComponent(node.entityId, TransformComponent);
      if (!transform) return;
      if (progress === null) {
        transform.scale[0] = 0;
        transform.scale[1] = 0;
        transform.scale[2] = 0;
      } else {
        const height = 0.25 + progress * 1.1;
        transform.scale[0] = 1.1;
        transform.scale[1] = height;
        transform.scale[2] = 1.1;
      }
      transform.updateLocalTransform();
    },
    moveTo(x: number, z: number) {
      const transform = world.getComponent(node.entityId, TransformComponent);
      if (!transform) return;
      transform.position[0] = x;
      transform.position[2] = z;
      transform.position[1] = sampleValleyHeight(field, x, z);
      transform.updateLocalTransform();
    },
  };
  return marker;
}

export type CampSiteMarker = CampSiteHandle & {
  moveTo: (x: number, z: number) => void;
};

const SITE_STRIDE = 20;

function createSiteMesh(): Mesh {
  const corners: Array<[number, number, number]> = [
    [-0.5, 0, -0.5],
    [0.5, 0, -0.5],
    [0.5, 1, -0.5],
    [-0.5, 1, -0.5],
    [-0.5, 0, 0.5],
    [0.5, 0, 0.5],
    [0.5, 1, 0.5],
    [-0.5, 1, 0.5],
  ];
  const vertices = new Float32Array(corners.length * SITE_STRIDE);
  for (const [index, corner] of corners.entries()) {
    const o = index * SITE_STRIDE;
    vertices[o] = corner[0];
    vertices[o + 1] = corner[1];
    vertices[o + 2] = corner[2];
    vertices[o + 7] = 0;
    vertices[o + 8] = 1;
    vertices[o + 9] = 0;
  }
  const indices = new Uint32Array([
    0, 1, 2, 0, 2, 3, 1, 5, 6, 1, 6, 2, 5, 4, 7, 5, 7, 6, 4, 0, 3, 4, 3, 7, 3, 2, 6, 3, 6, 7, 4, 5, 1,
    4, 1, 0,
  ]);
  return new Mesh(vertices, indices, 'camp-site');
}
