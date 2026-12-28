import { readAlbedoImage, type GlbTextureImage } from './glbTexture';

export type HutGlbMesh = {
  vertices: Float32Array;
  indices: Uint32Array;
  vertexCount: number;
  indexCount: number;
  min: [number, number, number];
  max: [number, number, number];
  uvs: Float32Array;
  textureImage: GlbTextureImage;
  doubleSided: boolean;
};

export type RiverSourceWaterMesh = {
  vertices: Float32Array;
  indices: Uint32Array;
  vertexCount: number;
  indexCount: number;
  min: [number, number, number];
  max: [number, number, number];
  uvs: Float32Array;
};

export type RiverSourceGlb = {
  garden: HutGlbMesh;
  water: RiverSourceWaterMesh;
};

type GltfJson = {
  accessors?: Array<{
    bufferView?: number;
    byteOffset?: number;
    componentType: number;
    count: number;
    type: string;
  }>;
  bufferViews?: Array<{
    byteOffset?: number;
    byteLength: number;
    byteStride?: number;
  }>;
  images?: Array<{ bufferView?: number; mimeType?: string }>;
  textures?: Array<{
    source?: number;
    extensions?: { EXT_texture_webp?: { source?: number } };
  }>;
  materials?: Array<{
    doubleSided?: boolean;
    pbrMetallicRoughness?: { baseColorTexture?: { index: number } };
  }>;
  meshes?: Array<{
    primitives: Array<{
      attributes: Record<string, number>;
      indices?: number;
      material?: number;
    }>;
  }>;
  nodes?: Array<{
    name?: string;
    mesh?: number;
    rotation?: [number, number, number, number];
    translation?: [number, number, number];
  }>;
};

const STRIDE = 20;

export function parsePropGlb(buffer: ArrayBuffer): HutGlbMesh {
  return parseHutGlb(buffer);
}

export function parseRiverSourceGlb(buffer: ArrayBuffer): RiverSourceGlb {
  const garden = parseHutGlb(buffer);
  const { json, bin } = readGlb(buffer);
  const waterMeshIndex = json.meshes?.findIndex((mesh, index) => index > 0 && mesh.primitives[0]) ?? -1;
  const named = json.nodes?.find((node) => node.name === 'water')?.mesh;
  const meshIndex = named ?? (waterMeshIndex >= 0 ? waterMeshIndex : -1);
  const primitive = meshIndex >= 0 ? json.meshes?.[meshIndex]?.primitives[0] : undefined;
  if (!primitive) {
    throw new Error('Le GLB de source n’a pas de plan d’eau.');
  }

  const positions = readAccessor(json, bin, primitive.attributes.POSITION, 3);
  const normals = readAccessor(json, bin, primitive.attributes.NORMAL, 3);
  const rotation = nodeRotationForMesh(json, meshIndex);
  const translation = nodeTranslationForMesh(json, meshIndex);
  const uvs =
    primitive.attributes.TEXCOORD_0 === undefined
      ? undefined
      : readAccessor(json, bin, primitive.attributes.TEXCOORD_0, 2);
  const indices = Uint32Array.from(readIndices(json, bin, primitive.indices));
  const vertices = new Float32Array(positions.count * STRIDE);
  const uvFlat = new Float32Array(positions.count * 2);
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];

  for (let i = 0; i < positions.count; i += 1) {
    const [rx, ry, rz] = rotateByQuat(
      positions.values[i * 3]!,
      positions.values[i * 3 + 1]!,
      positions.values[i * 3 + 2]!,
      rotation
    );
    const px = rx + translation[0];
    const py = ry + translation[1];
    const pz = rz + translation[2];
    const [nx, ny, nz] = rotateByQuat(
      normals.values[i * 3]!,
      normals.values[i * 3 + 1]!,
      normals.values[i * 3 + 2]!,
      rotation
    );
    const u = uvs ? uvs.values[i * 2]! : 0;
    const v = uvs ? uvs.values[i * 2 + 1]! : 0;
    const o = i * STRIDE;
    vertices[o] = px;
    vertices[o + 1] = py;
    vertices[o + 2] = pz;
    vertices[o + 3] = u;
    vertices[o + 4] = v;
    vertices[o + 7] = nx;
    vertices[o + 8] = ny;
    vertices[o + 9] = nz;
    vertices[o + 10] = 1;
    vertices[o + 16] = 1;
    vertices[o + 17] = 1;
    vertices[o + 18] = 1;
    vertices[o + 19] = 1;
    uvFlat[i * 2] = u;
    uvFlat[i * 2 + 1] = v;
    min[0] = Math.min(min[0], px);
    min[1] = Math.min(min[1], py);
    min[2] = Math.min(min[2], pz);
    max[0] = Math.max(max[0], px);
    max[1] = Math.max(max[1], py);
    max[2] = Math.max(max[2], pz);
  }

  if (!uvs) {
    fillPlanarUvs(vertices, uvFlat, positions.count, min, max);
  }

  return {
    garden,
    water: {
      vertices,
      indices,
      vertexCount: positions.count,
      indexCount: indices.length,
      min,
      max,
      uvs: uvFlat,
    },
  };
}

export function parseHutGlb(buffer: ArrayBuffer): HutGlbMesh {
  const { json, bin } = readGlb(buffer);
  return parseTexturedMesh(json, bin, 0);
}

/** Un modèle en plusieurs morceaux articulés, chacun autour de son pivot. */
export function parsePartsGlb(
  buffer: ArrayBuffer
): Array<{ name: string; pivot: [number, number, number]; mesh: HutGlbMesh }> {
  const { json, bin } = readGlb(buffer);
  return (json.nodes ?? []).flatMap(({ name, mesh, translation }) =>
    mesh === undefined
      ? []
      : [{ name: name ?? '', pivot: translation ?? [0, 0, 0], mesh: parseTexturedMesh(json, bin, mesh) }]
  );
}

function parseTexturedMesh(json: GltfJson, bin: Uint8Array, meshIndex: number): HutGlbMesh {
  const primitive = json.meshes?.[meshIndex]?.primitives[0];
  if (!primitive) {
    throw new Error('Le GLB de hutte n’a pas de mesh.');
  }

  const positions = readAccessor(json, bin, primitive.attributes.POSITION, 3);
  const normals = readAccessor(json, bin, primitive.attributes.NORMAL, 3);
  const rotation = nodeRotationForMesh(json, meshIndex);
  const uvs = readAccessor(json, bin, primitive.attributes.TEXCOORD_0, 2);
  const indices = Uint32Array.from(readIndices(json, bin, primitive.indices));
  const textureImage = readAlbedoImage(
    json,
    bin,
    primitive.material ?? 0,
    'Le GLB de hutte n’a pas de texture.'
  );
  const material = json.materials?.[primitive.material ?? 0];

  const vertices = new Float32Array(positions.count * STRIDE);
  const uvFlat = new Float32Array(positions.count * 2);
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];

  for (let i = 0; i < positions.count; i += 1) {
    const [px, py, pz] = rotateByQuat(
      positions.values[i * 3]!,
      positions.values[i * 3 + 1]!,
      positions.values[i * 3 + 2]!,
      rotation
    );
    const [nx, ny, nz] = rotateByQuat(
      normals.values[i * 3]!,
      normals.values[i * 3 + 1]!,
      normals.values[i * 3 + 2]!,
      rotation
    );
    const u = uvs.values[i * 2]!;
    const v = uvs.values[i * 2 + 1]!;
    const o = i * STRIDE;
    vertices[o] = px;
    vertices[o + 1] = py;
    vertices[o + 2] = pz;
    vertices[o + 3] = u;
    vertices[o + 4] = v;
    vertices[o + 7] = nx;
    vertices[o + 8] = ny;
    vertices[o + 9] = nz;
    vertices[o + 10] = 1;
    vertices[o + 16] = 1;
    vertices[o + 17] = 1;
    vertices[o + 18] = 1;
    vertices[o + 19] = 1;
    uvFlat[i * 2] = u;
    uvFlat[i * 2 + 1] = v;
    min[0] = Math.min(min[0], px);
    min[1] = Math.min(min[1], py);
    min[2] = Math.min(min[2], pz);
    max[0] = Math.max(max[0], px);
    max[1] = Math.max(max[1], py);
    max[2] = Math.max(max[2], pz);
  }

  return {
    vertices,
    indices,
    vertexCount: positions.count,
    indexCount: indices.length,
    min,
    max,
    uvs: uvFlat,
    textureImage,
    doubleSided: material?.doubleSided ?? false,
  };
}

function nodeRotationForMesh(
  json: GltfJson,
  meshIndex: number
): [number, number, number, number] {
  const node = json.nodes?.find((entry) => entry.mesh === meshIndex);
  return node?.rotation ?? [0, 0, 0, 1];
}

function nodeTranslationForMesh(
  json: GltfJson,
  meshIndex: number
): [number, number, number] {
  const node = json.nodes?.find((entry) => entry.mesh === meshIndex);
  return node?.translation ?? [0, 0, 0];
}

function fillPlanarUvs(
  vertices: Float32Array,
  uvFlat: Float32Array,
  count: number,
  min: [number, number, number],
  max: [number, number, number]
): void {
  const width = Math.max(max[0] - min[0], 1e-5);
  const depth = Math.max(max[2] - min[2], 1e-5);
  for (let i = 0; i < count; i += 1) {
    const o = i * STRIDE;
    const u = (vertices[o]! - min[0]) / width;
    const v = (vertices[o + 2]! - min[2]) / depth;
    vertices[o + 3] = u;
    vertices[o + 4] = v;
    uvFlat[i * 2] = u;
    uvFlat[i * 2 + 1] = v;
  }
}

function rotateByQuat(
  x: number,
  y: number,
  z: number,
  rotation: [number, number, number, number]
): [number, number, number] {
  const [qx, qy, qz, qw] = rotation;
  const ix = qw * x + qy * z - qz * y;
  const iy = qw * y + qz * x - qx * z;
  const iz = qw * z + qx * y - qy * x;
  const iw = -qx * x - qy * y - qz * z;
  return [
    ix * qw + iw * -qx + iy * -qz - iz * -qy,
    iy * qw + iw * -qy + iz * -qx - ix * -qz,
    iz * qw + iw * -qz + ix * -qy - iy * -qx,
  ];
}

function readGlb(buffer: ArrayBuffer): { json: GltfJson; bin: Uint8Array } {
  const view = new DataView(buffer);
  if (view.getUint32(0, true) !== 0x46546c67) {
    throw new Error('Le fichier de hutte n’est pas un GLB.');
  }
  const jsonLength = view.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLength))) as GltfJson;
  const binHeader = 20 + jsonLength;
  const binLength = view.getUint32(binHeader, true);
  return { json, bin: new Uint8Array(buffer, binHeader + 8, binLength) };
}

function readAccessor(
  json: GltfJson,
  bin: Uint8Array,
  accessorIndex: number | undefined,
  components: number
): { count: number; values: Float32Array } {
  if (accessorIndex === undefined) {
    throw new Error('Le GLB de hutte manque un attribut de mesh.');
  }
  const accessor = json.accessors?.[accessorIndex];
  const view = json.bufferViews?.[accessor?.bufferView ?? -1];
  if (!accessor || !view || accessor.componentType !== 5126) {
    throw new Error('Le GLB de hutte a un attribut illisible.');
  }
  const stride = view.byteStride ?? components * 4;
  const start = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  const values = new Float32Array(accessor.count * components);
  const data = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  for (let i = 0; i < accessor.count; i += 1) {
    for (let c = 0; c < components; c += 1) {
      values[i * components + c] = data.getFloat32(start + i * stride + c * 4, true);
    }
  }
  return { count: accessor.count, values };
}

function readIndices(
  json: GltfJson,
  bin: Uint8Array,
  accessorIndex: number | undefined
): Uint16Array | Uint32Array {
  if (accessorIndex === undefined) {
    throw new Error('Le GLB de hutte n’a pas d’indices.');
  }
  const accessor = json.accessors?.[accessorIndex];
  const view = json.bufferViews?.[accessor?.bufferView ?? -1];
  if (!accessor || !view) {
    throw new Error('Le GLB de hutte a des indices illisibles.');
  }
  const start = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  const data = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  if (accessor.componentType === 5123) {
    const indices = new Uint16Array(accessor.count);
    for (let i = 0; i < accessor.count; i += 1) {
      indices[i] = data.getUint16(start + i * 2, true);
    }
    return indices;
  }
  if (accessor.componentType === 5125) {
    const indices = new Uint32Array(accessor.count);
    for (let i = 0; i < accessor.count; i += 1) {
      indices[i] = data.getUint32(start + i * 4, true);
    }
    return indices;
  }
  throw new Error('Le GLB de hutte a un type d’indice non géré.');
}

