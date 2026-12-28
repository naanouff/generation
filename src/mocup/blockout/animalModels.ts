import { Mesh, type ResourceManager } from '@naanouff/w3dts-core';
import type { AnimalKind } from '../../game/model/animals';
import { parsePartsGlb } from './hutGlb';
import { propMaterial } from './materials';
import { fetchModelBuffer } from './modelPrefetch';
import { uploadGlbTexture } from './uploadGlbTexture';

const ANIMAL_URLS: Record<AnimalKind, string> = {
  rabbit: '/models/r8-a1-lapin.glb',
  deer: '/models/r8-a2-chevreuil.glb',
  boar: '/models/r8-a3-sanglier.glb',
};

export type AnimalPart = { name: string; pivot: readonly [number, number, number]; mesh: Mesh };
export type AnimalModel = { parts: AnimalPart[]; material: ReturnType<typeof propMaterial> };

export async function loadAnimalModel(
  resourceManager: ResourceManager,
  device: GPUDevice,
  kind: AnimalKind
): Promise<AnimalModel> {
  const parts = parsePartsGlb(await fetchModelBuffer(ANIMAL_URLS[kind]));
  const texture = await uploadGlbTexture(device, parts[0]!.mesh.textureImage);
  return {
    parts: parts.map(({ name, pivot, mesh }) => ({
      name,
      pivot,
      mesh: new Mesh(mesh.vertices, mesh.indices, `animal-${kind}-${name}`),
    })),
    material: propMaterial(resourceManager, `animal-${kind}`, texture, false),
  };
}
