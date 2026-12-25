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
  const hide = matteMaterial(resourceManager, 'Hide', PALETTE.hide);
  const thatch = matteMaterial(resourceManager, 'Thatch', PALETTE.thatch);
  const wood = matteMaterial(resourceManager, 'Wood', PALETTE.wood);
  const stone = matteMaterial(resourceManager, 'FireStone', PALETTE.stone);
  const fire = matteMaterial(resourceManager, 'FireGlow', PALETTE.fire, PALETTE.fire);
  const food = matteMaterial(resourceManager, 'Food', [0.72, 0.28, 0.22]);

  CAMP.shelters.forEach((shelter, index) => {
    const y = sampleValleyHeight(field, shelter.x, shelter.z);
    spawnMesh(
      scene,
      world,
      resourceManager,
      `ShelterBody${index}`,
      PrimitiveFactory.createCylinder(1.15, 1.35, 1.5, 18, 1),
      hide,
      { x: shelter.x, y: y + 0.75, z: shelter.z, yaw: shelter.yaw }
    );
    spawnMesh(
      scene,
      world,
      resourceManager,
      `ShelterRoof${index}`,
      PrimitiveFactory.createCylinder(0.15, 1.7, 1.1, 18, 1),
      thatch,
      { x: shelter.x, y: y + 1.85, z: shelter.z, yaw: shelter.yaw }
    );
    spawnMesh(
      scene,
      world,
      resourceManager,
      `ShelterDoor${index}`,
      PrimitiveFactory.createCube(0.7),
      wood,
      {
        x: shelter.x + Math.sin(shelter.yaw) * 1.15,
        y: y + 0.55,
        z: shelter.z + Math.cos(shelter.yaw) * 1.15,
        yaw: shelter.yaw,
        scale: [1.1, 1.4, 0.12],
      }
    );
  });

  for (let i = 0; i < 7; i += 1) {
    const angle = (i / 7) * Math.PI * 2;
    spawnMesh(
      scene,
      world,
      resourceManager,
      `FireStone${i}`,
      PrimitiveFactory.createSphere(0.22, 12, 12),
      stone,
      {
        x: CAMP.fire.x + Math.cos(angle) * 0.7,
        y: ground + 0.16,
        z: CAMP.fire.z + Math.sin(angle) * 0.7,
        scale: [1.1, 0.7, 1],
      }
    );
  }

  spawnMesh(
    scene,
    world,
    resourceManager,
    'FireCore',
    PrimitiveFactory.createSphere(0.48, 16, 16),
    fire,
    { x: CAMP.fire.x, y: ground + 0.7, z: CAMP.fire.z, scale: [1, 1.9, 1] }
  );

  for (let i = 0; i < 4; i += 1) {
    spawnMesh(
      scene,
      world,
      resourceManager,
      `WoodLog${i}`,
      PrimitiveFactory.createCylinder(0.12, 0.12, 1.3, 12, 1),
      wood,
      {
        x: CAMP.woodStock.x,
        y: ground + 0.14 + i * 0.16,
        z: CAMP.woodStock.z + (i % 2) * 0.18,
        yaw: 1.2,
        pitch: Math.PI / 2,
      }
    );
  }

  spawnMesh(
    scene,
    world,
    resourceManager,
    'FoodBasket',
    PrimitiveFactory.createCylinder(0.38, 0.32, 0.4, 14, 1),
    food,
    { x: CAMP.foodStock.x, y: ground + 0.2, z: CAMP.foodStock.z }
  );

  return { fireY: ground + 0.7 };
}
