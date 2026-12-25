import { type ResourceManager, type Scene, type World } from '@naanouff/w3dts-core';
import { RIVER, RIVER_SPLINE } from '../layout';
import { PALETTE } from '../palette';
import { createRiverMesh, createValleyMesh } from './heightMesh';
import { matteMaterial, valleyGroundMaterial } from './materials';
import { spawnMesh } from './spawn';
import { bakeValley, type ValleyHeightfield } from './valleyHeight';

export function buildValley(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager
): ValleyHeightfield {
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
  return field;
}
