export type GlbTextureImage = {
  bytes: Uint8Array;
  mimeType: string;
};

type GltfTextureJson = {
  images?: Array<{ bufferView?: number; mimeType?: string }>;
  textures?: Array<{
    source?: number;
    extensions?: { EXT_texture_webp?: { source?: number } };
  }>;
  materials?: Array<{
    pbrMetallicRoughness?: { baseColorTexture?: { index: number } };
  }>;
  bufferViews?: Array<{
    byteOffset?: number;
    byteLength: number;
  }>;
};

export function readAlbedoImage(
  json: GltfTextureJson,
  bin: Uint8Array,
  materialIndex: number,
  missingMessage: string
): GlbTextureImage {
  const textureIndex = json.materials?.[materialIndex]?.pbrMetallicRoughness?.baseColorTexture?.index;
  const texture = textureIndex === undefined ? undefined : json.textures?.[textureIndex];
  const imageIndex = texture?.extensions?.EXT_texture_webp?.source ?? texture?.source;
  const image = imageIndex === undefined ? undefined : json.images?.[imageIndex];
  const view = json.bufferViews?.[image?.bufferView ?? -1];
  if (!image || !view) {
    throw new Error(missingMessage);
  }
  return {
    bytes: bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength),
    mimeType: image.mimeType ?? 'image/png',
  };
}
