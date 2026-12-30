import type { ResourceManager } from '@naanouff/w3dts-core';
import { loadValleyShader } from './valleyShader';

export const GROUND_FIELDS_SHADER = '/shaders/compute/valley_ground_fields.compute.wgsl';
/** 5 cm par texel : une dizaine de texels dans la plus petite tache du sol. */
export const GROUND_FIELDS_SIZE = 2048;
const WORKGROUP = 8;

/**
 * Le motif du sol ne change jamais. La carte graphique le calcule une fois, puis le sol et l’herbe le
 * relisent : le recalculer à chaque pixel prenait près de la moitié de la passe opaque en 4K.
 */
export async function bakeGroundFields(resourceManager: ResourceManager, device: GPUDevice): Promise<void> {
  const code = await loadValleyShader(GROUND_FIELDS_SHADER);
  const pipeline = await device.createComputePipelineAsync({
    label: 'ValleyGroundFields',
    layout: 'auto',
    compute: { module: device.createShaderModule({ label: 'ValleyGroundFields', code }), entryPoint: 'main' },
  });
  const patches = createFieldTexture(device, 'ValleyGroundPatches');
  const places = createFieldTexture(device, 'ValleyGroundPlaces');

  const encoder = device.createCommandEncoder({ label: 'ValleyGroundFields' });
  const pass = encoder.beginComputePass();
  pass.setPipeline(pipeline);
  pass.setBindGroup(
    0,
    device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: patches.createView() },
        { binding: 1, resource: places.createView() },
      ],
    })
  );
  pass.dispatchWorkgroups(GROUND_FIELDS_SIZE / WORKGROUP, GROUND_FIELDS_SIZE / WORKGROUP);
  pass.end();
  device.queue.submit([encoder.finish()]);

  // Le moteur ne lie que ses propres noms sur un matériau PBR déjà plein : le sol n’a ni image ni lueur à lui.
  for (const material of ['ValleyGround', 'ValleyGrass']) {
    resourceManager.updateResourceProperty(material, 'baseColorTexture', patches);
    resourceManager.updateResourceProperty(material, 'emissiveTexture', places);
  }
}

function createFieldTexture(device: GPUDevice, label: string): GPUTexture {
  return device.createTexture({
    label,
    size: [GROUND_FIELDS_SIZE, GROUND_FIELDS_SIZE],
    format: 'rgba16float',
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING,
  });
}
