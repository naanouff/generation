import {
  PrimitiveFactory,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { CAMP } from '../layout';
import { PALETTE } from '../palette';
import { matteMaterial } from './materials';
import { spawnMesh } from './spawn';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export function buildCamp(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield
): { fireY: number } {
  const ground = sampleValleyHeight(field, CAMP.fire.x, CAMP.fire.z);
  const fire = matteMaterial(resourceManager, 'FireGlow', PALETTE.fire, PALETTE.fire);

  spawnMesh(
    scene,
    world,
    resourceManager,
    'FireCore',
    PrimitiveFactory.createSphere(0.28, 16, 16),
    fire,
    { x: CAMP.fire.x, y: ground + 0.42, z: CAMP.fire.z, scale: [1, 1.7, 1] }
  );

  return { fireY: ground + 0.48 };
}
