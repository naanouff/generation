import { RenderableComponent, type Mesh, type ResourceManager, type Scene, type SceneNode, type World } from '@naanouff/w3dts-core';
import type { Colony } from '../../game/colony';
import { cropStage } from '../../game/model/crops';
import { cropTexture, fieldCropMesh } from '../blockout/fieldCrops';
import { fieldSoilMesh, sownShare } from '../blockout/fieldSoil';
import { outdoorMaterial } from '../blockout/materials';
import { applyMeshVisibility } from '../blockout/meshVisibility';
import { fetchModelBuffer } from '../blockout/modelPrefetch';
import { spawnMesh } from '../blockout/spawn';
import { uploadGlbTexture } from '../blockout/uploadGlbTexture';
import type { ValleyHeightfield } from '../blockout/valleyHeight';

const SOIL_TEXTURE_URL = '/textures/sol-laboure.webp';
const YOUNG = { name: 'sprout', height: 0.1, ripeness: 0 } as const;

/** Une forme qui change avec la partie. Les mêmes reviennent chaque année : elles se gardent. */
type ChangingMesh = { node: SceneNode; shown: string; meshes: Map<string, Mesh> };

export type SownFieldHandle = { soil: ChangingMesh; crop: ChangingMesh };

export async function spawnSownField(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield
): Promise<SownFieldHandle> {
  const bytes = new Uint8Array(await fetchModelBuffer(SOIL_TEXTURE_URL));
  const [earth, straw] = await Promise.all([uploadGlbTexture(device, { bytes, mimeType: 'image/webp' }), cropTexture(device)]);
  const hidden = (name: string, mesh: Mesh, texture: GPUTexture, doubleSided: boolean): ChangingMesh => {
    const material = outdoorMaterial(resourceManager, name, texture, doubleSided);
    const node = spawnMesh(scene, world, resourceManager, name, mesh, material, { x: 0, y: 0, z: 0 });
    applyMeshVisibility(world, node, false, false);
    return { node, shown: '', meshes: new Map() };
  };
  return {
    soil: hidden('field-soil', fieldSoilMesh(field, { x: 0, z: 0 }, 1), earth, false),
    crop: hidden('field-crop', fieldCropMesh(field, { x: 0, z: 0 }, YOUNG), straw, true),
  };
}

/** Le champ se montre sillon par sillon à mesure qu’on le sème, puis ses tiges suivent les saisons. */
export function syncSownField(
  handle: SownFieldHandle,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield,
  { structures, day }: Pick<Colony, 'structures' | 'day'>
): void {
  const sown = structures.find(({ kind }) => kind === 'sown_field');
  const share = sown ? sownShare(sown) : 0;
  const at = sown && `${sown.position.x},${sown.position.z}`;
  show(handle.soil, sown && share > 0 ? `${at},${share}` : '', () => fieldSoilMesh(field, sown!.position, share));
  const stage = sown?.state === 'standing' ? cropStage(day, sown.sownOn) : null;
  show(handle.crop, stage ? `${at},${stage.name},${stage.height},${stage.ripeness}` : '', () => fieldCropMesh(field, sown!.position, stage!));

  function show(shape: ChangingMesh, wanted: string, build: () => Mesh): void {
    if (wanted === shape.shown) return;
    shape.shown = wanted;
    applyMeshVisibility(world, shape.node, wanted !== '', false);
    const renderable = world.getComponent(shape.node.entityId, RenderableComponent);
    if (!wanted || !renderable) return;
    let mesh = shape.meshes.get(wanted);
    if (!mesh) {
      mesh = build();
      resourceManager.uploadMesh(mesh);
      shape.meshes.set(wanted, mesh);
    }
    renderable.mesh = mesh;
  }
}
