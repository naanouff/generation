import type { ResourceManager, Scene, World } from '@naanouff/w3dts-core';
import { loadCharacterSpawner, type CharacterOptions } from '../../mocup/blockout/inhabitantModels';
import type { InhabitantBody } from '../../mocup/layout';
import type { ValleyHeightfield } from '../../mocup/blockout/valleyHeight';
import { rehearsalFace } from './rehearsalFace';

/** Les personnages filmés de près : la version de gros plan quand elle existe, et un visage qui joue. */
export function loadStageCharacters(
  { scene, world }: { scene: Scene; world: World },
  field: ValleyHeightfield,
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
