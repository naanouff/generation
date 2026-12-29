import { TextureLoader } from '@naanouff/w3dts-core';
import type { GlbTextureImage } from './glbTexture';

export async function uploadGlbTexture(
  device: GPUDevice,
  image: GlbTextureImage
): Promise<GPUTexture> {
  const copy = new Uint8Array(image.bytes.byteLength);
  copy.set(image.bytes);
  const bitmap = await createImageBitmap(new Blob([copy], { type: image.mimeType }));
  const uploaded = TextureLoader.fromImageBitmap(device, bitmap, { flipY: false });
  bitmap.close();
  return uploaded.texture;
}
