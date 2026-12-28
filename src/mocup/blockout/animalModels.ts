import type { ResourceManager } from '@naanouff/w3dts-core';
import type { AnimalKind } from '../../game/model/animals';
import { loadSkinnedModel, type SkinnedModel } from './skinnedModel';

export const ANIMAL_URLS: Record<AnimalKind, string> = {
  rabbit: '/models/animal-lievre.glb',
  duck: '/models/animal-canard.glb',
  deer: '/models/animal-biche.glb',
  boar: '/models/animal-sanglier.glb',
};

export function loadAnimalModel(
  resourceManager: ResourceManager,
  device: GPUDevice,
  kind: AnimalKind
): Promise<SkinnedModel> {
  return loadSkinnedModel(resourceManager, device, { id: `animal-${kind}`, url: ANIMAL_URLS[kind] });
}
