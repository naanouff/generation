import { type ResourceManager, type Scene, type World } from '@naanouff/w3dts-core';
import { RIVER, RIVER_SPLINE } from '../layout';
import { PALETTE } from '../palette';
import { spawnGrassField, type GrassLodHandle } from './grassField';
import { createRiverMesh, createValleyMesh } from './heightMesh';
import { matteMaterial, valleyGrassMaterial, valleyGroundMaterial } from './materials';
import { spawnMesh } from './spawn';
import { bakeValley, type ValleyHeightfield } from './valleyHeight';

export type ValleyBuild = {
  field: ValleyHeightfield;
  grass: GrassLodHandle;
};

export function buildValley(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice
): ValleyBuild {
  const field = bakeValley();
  spawnMesh(
    scene,
    world,
    resourceManager,
    'Valley',
    createValleyMesh(field),
    valleyGroundMaterial(resourceManager),
    { x: 0, y: 0, z: 0 }
  );
  const grass = spawnGrassField(
    scene,
    world,
    resourceManager,
    device,
    valleyGrassMaterial(resourceManager),
    field
  );
  spawnMesh(
    scene,
    world,
    resourceManager,
    'River',
    createRiverMesh(field, RIVER_SPLINE, RIVER.waterHalfWidth, 0.02),
    matteMaterial(resourceManager, 'ValleyWater', PALETTE.water, [0.05, 0.12, 0.16], {
      doubleSided: true,
    }),
    { x: 0, y: 0, z: 0 }
  );
  return { field, grass };
}
