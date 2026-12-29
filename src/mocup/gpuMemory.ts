export type GpuMemory = { bytes: () => number };

type TextureShape = Pick<
  GPUTexture,
  'width' | 'height' | 'depthOrArrayLayers' | 'mipLevelCount' | 'sampleCount' | 'format'
>;

/** Les petits tampons naissent et meurent à chaque image sans peser : les suivre coûterait plus qu’ils ne valent. */
const SMALLEST_BUFFER = 64 * 1024;

export function textureBytes(texture: TextureShape): number {
  let pixels = 0;
  for (let level = 0; level < texture.mipLevelCount; level += 1) {
    pixels += Math.max(1, texture.width >> level) * Math.max(1, texture.height >> level);
  }
  return pixels * texture.depthOrArrayLayers * texture.sampleCount * bytesPerPixel(texture.format);
}

/**
 * Compte ce que la vallée réserve sur la carte graphique. Le moteur ne suit que ses modèles et ses
 * images : l’herbe et les cibles de rendu, les plus lourdes en 4K, lui échappent.
 */
export function trackGpuMemory(device: GPUDevice): GpuMemory {
  let total = 0;
  const release = new FinalizationRegistry<{ bytes: number }>((held) => {
    total -= held.bytes;
    held.bytes = 0;
  });

  const follow = <T extends GPUBuffer | GPUTexture>(resource: T, bytes: number): T => {
    const held = { bytes };
    total += bytes;
    release.register(resource, held);
    const destroy = resource.destroy.bind(resource);
    resource.destroy = () => {
      total -= held.bytes;
      held.bytes = 0;
      return destroy();
    };
    return resource;
  };

  const createBuffer = device.createBuffer.bind(device);
  const createTexture = device.createTexture.bind(device);
  device.createBuffer = (descriptor) => {
    const buffer = createBuffer(descriptor);
    return descriptor.size < SMALLEST_BUFFER ? buffer : follow(buffer, descriptor.size);
  };
  device.createTexture = (descriptor) => {
    const texture = createTexture(descriptor);
    return follow(texture, textureBytes(texture));
  };
  return { bytes: () => total };
}

function bytesPerPixel(format: GPUTextureFormat): number {
  // Formats compressés : un bloc de 4 × 4 pixels, sur 8 ou 16 octets.
  if (format.startsWith('bc1') || format.startsWith('bc4')) return 0.5;
  if (format.startsWith('bc') || format.startsWith('astc') || format.startsWith('etc2')) return 1;
  if (format.startsWith('depth') || format.startsWith('stencil')) return format.includes('16') ? 2 : 4;
  if (format.startsWith('rgb10') || format.startsWith('rg11') || format.startsWith('rgb9')) return 4;
  const [, channels = 'rgba', bits = '8'] = /^([a-z]+)(\d+)/.exec(format) ?? [];
  return (channels.length * Number(bits)) / 8;
}
