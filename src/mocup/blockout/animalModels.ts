import type { ResourceManager } from '@naanouff/w3dts-core';
import type { AnimalKind } from '../../game/model/animals';
import { loadSkinnedModel, type SkinnedModel } from './skinnedModel';

export const ANIMAL_URLS: Record<AnimalKind, string> = {
  rabbit: '/models/animal-lievre.glb',
  duck: '/models/animal-canard.glb',
  deer: '/models/animal-biche.glb',
  boar: '/models/animal-sanglier.glb',
};

/** La cane a le corps et les gestes du canard : seul son plumage change. */
export const DUCK_HEN_URL = '/models/animal-cane.glb';

/** Un modèle à charger : une espèce, ou la cane. */
export type AnimalLook = AnimalKind | 'duckHen';

/** `rank` : le rang de la bête parmi celles de son espèce. Le premier canard est un mâle, le suivant une cane. */
export function animalLook(kind: AnimalKind, rank: number): AnimalLook {
  return kind === 'duck' && rank % 3 === 1 ? 'duckHen' : kind;
}

export function loadAnimalModel(
  resourceManager: ResourceManager,
  device: GPUDevice,
  look: AnimalLook
): Promise<SkinnedModel> {
  return loadSkinnedModel(resourceManager, device, {
    id: `animal-${look}`,
    url: look === 'duckHen' ? DUCK_HEN_URL : ANIMAL_URLS[look],
  });
}
