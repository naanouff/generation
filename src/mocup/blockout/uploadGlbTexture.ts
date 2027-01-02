import { TextureLoader } from '@naanouff/w3dts-core';
import type { GlbTextureImage } from './glbTexture';

/** Plus grand, le gain ne se voit pas à l’écran et la carte graphique paie quatre fois la mémoire. */
const MAX_TEXTURE_SIDE = 2048;

/** Ce qui reste d’une image une fois au GPU : la garder retiendrait tout le fichier du modèle. */
export const UPLOADED_IMAGE: GlbTextureImage = { bytes: new Uint8Array(0), mimeType: 'image/png' };

export async function uploadGlbTexture(
  device: GPUDevice,
  image: GlbTextureImage
): Promise<GPUTexture> {
  const copy = new Uint8Array(image.bytes.byteLength);
  copy.set(image.bytes);
  const bitmap = await capped(await createImageBitmap(new Blob([copy], { type: image.mimeType })));
  const uploaded = TextureLoader.fromImageBitmap(device, bitmap, { flipY: false });
  bitmap.close();
  return uploaded.texture;
}

async function capped(image: ImageBitmap): Promise<ImageBitmap> {
  const share = MAX_TEXTURE_SIDE / Math.max(image.width, image.height);
  if (share >= 1) return image;
  const small = await createImageBitmap(image, {
    resizeWidth: Math.round(image.width * share),
    resizeHeight: Math.round(image.height * share),
    resizeQuality: 'high',
  });
  image.close();
  return small;
}
