import type { ResourceManager } from '@naanouff/w3dts-core';
import {
  GROUND_WEAR_TEXTURE_SIZE,
  packGroundWearTexture,
} from './groundWear';

const ROW_BYTES = 256 * Math.ceil((GROUND_WEAR_TEXTURE_SIZE * 4) / 256);

let wearTexture: GPUTexture | null = null;
let bound = false;

export function resetValleyPathMask(): void {
  wearTexture = null;
  bound = false;
}

export function uploadValleyPathMask(
  resourceManager: ResourceManager,
  device: GPUDevice
): void {
  const texture = ensureWearTexture(device);
  const packed = packGroundWearTexture();
  const padded = new Uint8Array(ROW_BYTES * GROUND_WEAR_TEXTURE_SIZE);
  for (let row = 0; row < GROUND_WEAR_TEXTURE_SIZE; row += 1) {
    const source = row * GROUND_WEAR_TEXTURE_SIZE * 4;
    padded.set(packed.subarray(source, source + GROUND_WEAR_TEXTURE_SIZE * 4), row * ROW_BYTES);
  }
  device.queue.writeTexture(
    { texture },
    padded,
    { bytesPerRow: ROW_BYTES, rowsPerImage: GROUND_WEAR_TEXTURE_SIZE },
    { width: GROUND_WEAR_TEXTURE_SIZE, height: GROUND_WEAR_TEXTURE_SIZE }
  );
  if (bound) return;
  resourceManager.updateResourceProperty('ValleyGround', 'pathMaskTexture', texture);
  resourceManager.updateResourceProperty('ValleyGrass', 'pathMaskTexture', texture);
  bound = true;
}

function ensureWearTexture(device: GPUDevice): GPUTexture {
  if (wearTexture) return wearTexture;
  wearTexture = device.createTexture({
    label: 'ValleyPathMask',
    size: [GROUND_WEAR_TEXTURE_SIZE, GROUND_WEAR_TEXTURE_SIZE],
    format: 'rgba8unorm',
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
  });
  return wearTexture;
}
