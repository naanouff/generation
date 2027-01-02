import { Mesh, type ResourceManager } from '@naanouff/w3dts-core';
import { isClosed } from './closedMesh';
import { parsePropGlb, type HutGlbMesh } from './hutGlb';
import { foliageMaterial, lilyMaterial, outdoorMaterial, propMaterial, type FoliageKind } from './materials';
import { fetchModelBuffer, releaseModelBuffer } from './modelPrefetch';
import { UPLOADED_IMAGE, uploadGlbTexture } from './uploadGlbTexture';

export const PROP_GROUND_SINK = 0.04;

/** `lily` flotte sur l’eau, `sheltered` ne prend jamais la neige. */
export type PropSurface = 'lily' | 'sheltered';

export type PropModelRef = {
  id: string;
  url: string;
};

export function propPlacement(input: {
  groundY: number;
  minY: number;
  maxY: number;
  targetHeight: number;
  x: number;
  z: number;
  yaw: number;
}): { x: number; y: number; z: number; yaw: number; scale: number } {
  const height = Math.max(input.maxY - input.minY, 1e-5);
  const scale = input.targetHeight / height;
  return {
    x: input.x,
    y: input.groundY - input.minY * scale - PROP_GROUND_SINK,
    z: input.z,
    yaw: input.yaw,
    scale,
  };
}

type UploadedProp = { parsed: HutGlbMesh; mesh: Mesh; material: ReturnType<typeof propMaterial> };

/** Chaque gestionnaire a les siens : une scène de passage qui reprend ses modèles ne les retire pas au jeu. */
let uploadedProps = new WeakMap<ResourceManager, Map<string, Promise<UploadedProp>>>();

export function resetUploadedPropCache(): void {
  uploadedProps = new WeakMap();
}

function propsOf(resourceManager: ResourceManager): Map<string, Promise<UploadedProp>> {
  const known = uploadedProps.get(resourceManager) ?? new Map<string, Promise<UploadedProp>>();
  uploadedProps.set(resourceManager, known);
  return known;
}

export async function loadUploadedProp(
  resourceManager: ResourceManager,
  device: GPUDevice,
  model: PropModelRef,
  foliage?: FoliageKind,
  surface?: PropSurface
): Promise<{ parsed: HutGlbMesh; mesh: Mesh; material: ReturnType<typeof propMaterial> }> {
  const key = `${model.url}|${foliage ?? ''}|${surface ?? ''}`;
  const props = propsOf(resourceManager);
  const cached = props.get(key);
  if (cached) return cached;
  const pending = uploadProp(resourceManager, device, model, foliage, surface);
  props.set(key, pending);
  try {
    return await pending;
  } catch (error) {
    props.delete(key);
    throw error;
  }
}

async function uploadProp(
  resourceManager: ResourceManager,
  device: GPUDevice,
  model: PropModelRef,
  foliage?: FoliageKind,
  surface?: PropSurface
): Promise<{ parsed: HutGlbMesh; mesh: Mesh; material: ReturnType<typeof propMaterial> }> {
  const parsed = await loadPropModel(model.url);
  const mesh = new Mesh(parsed.vertices, parsed.indices, model.id);
  const texture = await uploadGlbTexture(device, parsed.textureImage);
  const doubleSided = parsed.doubleSided && !isClosed(parsed.vertices, parsed.indices);
  const material =
    surface === 'lily'
      ? lilyMaterial(resourceManager, `${model.id}-water`, texture, doubleSided)
      : foliage
        ? foliageMaterial(
            resourceManager,
            `${model.id}-wind`,
            texture,
            doubleSided,
            foliage,
            parsed.min[1],
            Math.max(parsed.max[1] - parsed.min[1], 1e-5)
          )
        : surface === 'sheltered'
          ? propMaterial(resourceManager, model.id, texture, doubleSided)
          : outdoorMaterial(resourceManager, model.id, texture, doubleSided);
  releaseModelBuffer(model.url);
  return { parsed: { ...parsed, textureImage: UPLOADED_IMAGE }, mesh, material };
}

/** La forme seule d’un modèle, sans sa texture. Celle d’un modèle déjà au GPU ne se relit pas. */
export async function loadPropShape(resourceManager: ResourceManager, url: string): Promise<HutGlbMesh> {
  for (const [key, uploaded] of propsOf(resourceManager)) {
    if (key.startsWith(`${url}|`)) return (await uploaded).parsed;
  }
  return loadPropModel(url);
}

async function loadPropModel(url: string): Promise<HutGlbMesh> {
  return parsePropGlb(await fetchModelBuffer(url));
}

