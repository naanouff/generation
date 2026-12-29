import {
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { CAMP } from '../layout';
import { attachInhabitantAgents } from '../navRuntime';
import { spawnCharacterInhabitants } from './inhabitantModels';
import { type ValleyHeightfield } from './valleyHeight';

export async function buildInhabitants(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield
): Promise<number[]> {
  const entities = await spawnCharacterInhabitants(
    scene,
    world,
    resourceManager,
    device,
    field,
    CAMP.inhabitants
  );
  attachInhabitantAgents(world, entities);
  return entities;
}

export function inhabitantCount(): number {
  return CAMP.inhabitants.length;
}
