import type { ResourceManager } from '@naanouff/w3dts-core';
import { loadCharacterSpawner, type CharacterOptions } from '../../mocup/blockout/inhabitantModels';
import type { InhabitantBody } from '../../mocup/layout';
import type { ValleySceneHandles } from '../../mocup/scene/valleyWorldBuilder';
import { rehearsalFace } from './rehearsalFace';

/** Les personnages filmés de près : la version de gros plan quand elle existe, et un visage qui joue. */
export function loadStageCharacters(
  { scene, world, field }: Pick<ValleySceneHandles, 'scene' | 'world' | 'field'>,
  resourceManager: ResourceManager,
  device: GPUDevice,
  bodies: readonly InhabitantBody[],
  options: CharacterOptions = {}
): ReturnType<typeof loadCharacterSpawner> {
  return loadCharacterSpawner(scene, world, resourceManager, device, field, bodies, {
    detailed: true,
    reshape: rehearsalFace,
    ...options,
  });
}
