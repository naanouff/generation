import { RenderableComponent, type ResourceManager, type Scene, type SceneNode, type World } from '@naanouff/w3dts-core';
import type { Colony } from '../../game/colony';
import { fieldSoilMesh, sownShare } from '../blockout/fieldSoil';
import { outdoorMaterial } from '../blockout/materials';
import { applyMeshVisibility } from '../blockout/meshVisibility';
import { fetchModelBuffer } from '../blockout/modelPrefetch';
import { spawnMesh } from '../blockout/spawn';
import { uploadGlbTexture } from '../blockout/uploadGlbTexture';
import type { ValleyHeightfield } from '../blockout/valleyHeight';

const SOIL_TEXTURE_URL = '/textures/sol-laboure.webp';

export type SownFieldHandle = { node: SceneNode; shown: string };

export async function spawnSownField(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield
): Promise<SownFieldHandle> {
  const bytes = new Uint8Array(await fetchModelBuffer(SOIL_TEXTURE_URL));
  const texture = await uploadGlbTexture(device, { bytes, mimeType: 'image/webp' });
  const material = outdoorMaterial(resourceManager, 'field-soil', texture, false);
  const mesh = fieldSoilMesh(field, { x: 0, z: 0 }, 1);
  const node = spawnMesh(scene, world, resourceManager, 'SownField', mesh, material, { x: 0, y: 0, z: 0 });
  applyMeshVisibility(world, node, false, false);
  return { node, shown: '' };
}

/** Le champ se montre sillon par sillon, à mesure qu’on le sème. */
export function syncSownField(
  handle: SownFieldHandle,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield,
  structures: Colony['structures']
): void {
  const sown = structures.find(({ kind }) => kind === 'sown_field');
  const share = sown ? sownShare(sown) : 0;
  const wanted = sown && share > 0 ? `${sown.position.x},${sown.position.z},${share}` : '';
  if (wanted === handle.shown) return;
  handle.shown = wanted;
  applyMeshVisibility(world, handle.node, wanted !== '', false);
  const renderable = world.getComponent(handle.node.entityId, RenderableComponent);
  if (!sown || !wanted || !renderable) return;
  const mesh = fieldSoilMesh(field, sown.position, share);
  resourceManager.uploadMesh(mesh);
  renderable.mesh = mesh;
}
