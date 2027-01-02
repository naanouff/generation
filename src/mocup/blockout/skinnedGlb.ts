import { readAlbedoImage, type GlbTextureImage } from './glbTexture';

export type SkinnedGlbNode = {
  name: string;
  children: number[];
  mesh?: number;
  skin?: number;
  translation: [number, number, number];
  rotation: [number, number, number, number];
  scale: [number, number, number];
};

export type SkinnedGlbClip = {
  name: string;
  channels: Array<{
    samplerIndex: number;
    targetNodeIndex: number;
    path: 'translation' | 'rotation' | 'scale' | 'weights';
  }>;
  samplers: Array<{
    interpolation: 'STEP' | 'LINEAR' | 'CUBICSPLINE';
    input: Float32Array;
    output: Float32Array;
  }>;
};

export type AnimBanqueGlb = {
  nodes: SkinnedGlbNode[];
  clips: SkinnedGlbClip[];
};

/** Le déplacement de chaque sommet, x y z, par nom de forme. */
export type SkinnedGlbMorphs = ReadonlyMap<string, Float32Array>;

export type SkinnedGlbMesh = {
  vertices: Float32Array;
  indices: Uint32Array;
  vertexCount: number;
  indexCount: number;
  min: [number, number, number];
  max: [number, number, number];
  textureImage: GlbTextureImage;
  doubleSided: boolean;
  skinVertexData: ArrayBuffer;
  jointIndices: number[];
  inverseBindMatrices: Float32Array;
  nodes: SkinnedGlbNode[];
  sceneRoots: number[];
  meshNodeIndex: number;
  morphs: SkinnedGlbMorphs;
  clips: SkinnedGlbClip[];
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
  images?: Array<{ bufferView?: number }>;
  textures?: Array<{
    source?: number;
    extensions?: { EXT_texture_webp?: { source?: number } };
  }>;
  materials?: Array<{
    doubleSided?: boolean;
    pbrMetallicRoughness?: { baseColorTexture?: { index: number } };
  }>;
  meshes?: Array<{
    extras?: { targetNames?: string[] };
    primitives: Array<{
      attributes: Record<string, number>;
      indices?: number;
      material?: number;
      targets?: Array<Record<string, number>>;
    }>;
  }>;
  skins?: Array<{
    joints: number[];
    inverseBindMatrices?: number;
  }>;
  nodes?: Array<{
    name?: string;
    children?: number[];
    mesh?: number;
    skin?: number;
    translation?: [number, number, number];
    rotation?: [number, number, number, number];
    scale?: [number, number, number];
  }>;
  scenes?: Array<{ nodes?: number[] }>;
  scene?: number;
  animations?: Array<{
    name?: string;
    samplers?: Array<{
      input?: number;
      output?: number;
      interpolation?: string;
    }>;
    channels?: Array<{
      sampler?: number;
      target?: { node?: number; path?: string };
    }>;
  }>;
};

const STRIDE = 20;
const SKIN_STRIDE = 32;

export function parseAnimBanque(buffer: ArrayBuffer): AnimBanqueGlb {
  const { json, bin } = readGlb(buffer);
  return {
    nodes: readNodes(json),
    clips: readClips(json, bin),
  };
}

export function parseSkinnedGlb(buffer: ArrayBuffer): SkinnedGlbMesh {
  const { json, bin } = readGlb(buffer);
  const primitive = json.meshes?.[0]?.primitives[0];
  if (!primitive) {
    throw new Error('Le GLB de personnage n’a pas de mesh.');
  }
  const meshNodeIndex = json.nodes?.findIndex((node) => node.mesh === 0 && node.skin !== undefined) ?? -1;
  const meshNode = meshNodeIndex >= 0 ? json.nodes?.[meshNodeIndex] : undefined;
  const skin = meshNode?.skin === undefined ? undefined : json.skins?.[meshNode.skin];
  if (!skin) {
    throw new Error('Le GLB de personnage n’a pas de squelette.');
  }

  const positions = readFloatAccessor(json, bin, primitive.attributes.POSITION, 3);
  const normals = readFloatAccessor(json, bin, primitive.attributes.NORMAL, 3);
  const uvs = readFloatAccessor(json, bin, primitive.attributes.TEXCOORD_0, 2);
  const joints = readJointAccessor(json, bin, primitive.attributes.JOINTS_0);
  const weights = readFloatAccessor(json, bin, primitive.attributes.WEIGHTS_0, 4);
  const shine = primitive.attributes._SHINE;
  const shines = shine === undefined ? null : readFloatAccessor(json, bin, shine, 1).values;
  const indices = Uint32Array.from(readIndices(json, bin, primitive.indices));
  const textureImage = readAlbedoImage(
    json,
    bin,
    primitive.material ?? 0,
    'Le GLB de personnage n’a pas de texture.'
  );
  const material = json.materials?.[primitive.material ?? 0];
  const inverseBindMatrices = readFloatAccessor(json, bin, skin.inverseBindMatrices, 16).values;

  const vertices = new Float32Array(positions.count * STRIDE);
  const skinBuffer = new ArrayBuffer(positions.count * SKIN_STRIDE);
  const skinView = new DataView(skinBuffer);
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];

  for (let i = 0; i < positions.count; i += 1) {
    const px = positions.values[i * 3]!;
    const py = positions.values[i * 3 + 1]!;
    const pz = positions.values[i * 3 + 2]!;
    const o = i * STRIDE;
    vertices[o] = px;
    vertices[o + 1] = py;
    vertices[o + 2] = pz;
    vertices[o + 3] = uvs.values[i * 2]!;
    vertices[o + 4] = uvs.values[i * 2 + 1]!;
    vertices[o + 5] = uvs.values[i * 2]!;
    vertices[o + 6] = uvs.values[i * 2 + 1]!;
    vertices[o + 7] = normals.values[i * 3]!;
    vertices[o + 8] = normals.values[i * 3 + 1]!;
    vertices[o + 9] = normals.values[i * 3 + 2]!;
    vertices[o + 10] = 1;
    vertices[o + 13] = 1;
    // Le rouge dit ce qui est mat : un œil mouillé est à 0. Le moteur se sert déjà de l’opacité.
    vertices[o + 16] = 1 - (shines?.[i] ?? 0);
    vertices[o + 17] = 1;
    vertices[o + 18] = 1;
    vertices[o + 19] = 1;

    const skinOffset = i * SKIN_STRIDE;
    for (let c = 0; c < 4; c += 1) {
      skinView.setUint32(skinOffset + c * 4, joints[i * 4 + c]!, true);
      skinView.setFloat32(skinOffset + 16 + c * 4, weights.values[i * 4 + c]!, true);
    }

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
    textureImage,
    doubleSided: material?.doubleSided ?? false,
    skinVertexData: skinBuffer,
    jointIndices: [...skin.joints],
    inverseBindMatrices,
    nodes: readNodes(json),
    sceneRoots: [...(json.scenes?.[json.scene ?? 0]?.nodes ?? [])],
    meshNodeIndex,
    morphs: readMorphs(json, bin),
    clips: readClips(json, bin),
  };
}

/** Blender écrit le nom des formes dans les `extras` du mesh. */
function readMorphs(json: GltfJson, bin: Uint8Array): SkinnedGlbMorphs {
  const mesh = json.meshes?.[0];
  return new Map(
    (mesh?.primitives[0]?.targets ?? []).map((target, index) => [
      mesh?.extras?.targetNames?.[index] ?? `target-${index}`,
      readFloatAccessor(json, bin, target.POSITION, 3).values,
    ])
  );
}

function readNodes(json: GltfJson): SkinnedGlbNode[] {
  return (json.nodes ?? []).map((node, index) => ({
    name: node.name ?? `node-${index}`,
    children: [...(node.children ?? [])],
    mesh: node.mesh,
    skin: node.skin,
    translation: node.translation ?? [0, 0, 0],
    rotation: node.rotation ?? [0, 0, 0, 1],
    scale: node.scale ?? [1, 1, 1],
  }));
}

function readClips(json: GltfJson, bin: Uint8Array): SkinnedGlbClip[] {
  return (json.animations ?? []).map((animation, index) => ({
    name: animation.name ?? `clip-${index}`,
    channels: (animation.channels ?? []).map((channel) => {
      const path = channel.target?.path;
      if (
        channel.sampler === undefined ||
        channel.target?.node === undefined ||
        (path !== 'translation' && path !== 'rotation' && path !== 'scale' && path !== 'weights')
      ) {
        throw new Error('Le GLB de personnage a un canal d’animation illisible.');
      }
      return {
        samplerIndex: channel.sampler,
        targetNodeIndex: channel.target.node,
        path,
      };
    }),
    samplers: (animation.samplers ?? []).map((sampler) => ({
      interpolation: samplerInterpolation(sampler.interpolation),
      input: readFloatAccessor(json, bin, sampler.input, 1).values,
      output: readFloatAccessor(
        json,
        bin,
        sampler.output,
        accessorComponents(json, sampler.output)
      ).values,
    })),
  }));
}

function samplerInterpolation(value: string | undefined): 'STEP' | 'LINEAR' | 'CUBICSPLINE' {
  if (value === undefined || value === 'LINEAR') return 'LINEAR';
  if (value === 'STEP' || value === 'CUBICSPLINE') return value;
  throw new Error('Le GLB de personnage a une interpolation d’animation non gérée.');
}

function accessorComponents(json: GltfJson, accessorIndex: number | undefined): number {
  const type = json.accessors?.[accessorIndex ?? -1]?.type;
  if (type === 'SCALAR') return 1;
  if (type === 'VEC3') return 3;
  if (type === 'VEC4') return 4;
  if (type === 'MAT4') return 16;
  throw new Error('Le GLB de personnage a un attribut d’animation illisible.');
}

function readGlb(buffer: ArrayBuffer): { json: GltfJson; bin: Uint8Array } {
  const view = new DataView(buffer);
  if (view.getUint32(0, true) !== 0x46546c67) {
    throw new Error('Le fichier de personnage n’est pas un GLB.');
  }
  const jsonLength = view.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLength))) as GltfJson;
  const binHeader = 20 + jsonLength;
  const binLength = view.getUint32(binHeader, true);
  return { json, bin: new Uint8Array(buffer, binHeader + 8, binLength) };
}

function readFloatAccessor(
  json: GltfJson,
  bin: Uint8Array,
  accessorIndex: number | undefined,
  components: number
): { count: number; values: Float32Array } {
  if (accessorIndex === undefined) {
    throw new Error('Le GLB de personnage manque un attribut.');
  }
  const accessor = json.accessors?.[accessorIndex];
  const view = json.bufferViews?.[accessor?.bufferView ?? -1];
  if (!accessor || !view || accessor.componentType !== 5126) {
    throw new Error('Le GLB de personnage a un attribut illisible.');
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

function readJointAccessor(
  json: GltfJson,
  bin: Uint8Array,
  accessorIndex: number | undefined
): Uint32Array {
  if (accessorIndex === undefined) {
    throw new Error('Le GLB de personnage manque les indices d’os.');
  }
  const accessor = json.accessors?.[accessorIndex];
  const view = json.bufferViews?.[accessor?.bufferView ?? -1];
  if (!accessor || !view || accessor.type !== 'VEC4') {
    throw new Error('Le GLB de personnage a des indices d’os illisibles.');
  }
  const stride = view.byteStride ?? (accessor.componentType === 5121 ? 4 : 8);
  const start = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  const values = new Uint32Array(accessor.count * 4);
  const data = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  for (let i = 0; i < accessor.count; i += 1) {
    for (let c = 0; c < 4; c += 1) {
      const offset = start + i * stride + c * (accessor.componentType === 5121 ? 1 : 2);
      if (accessor.componentType === 5121) {
        values[i * 4 + c] = data.getUint8(offset);
      } else if (accessor.componentType === 5123) {
        values[i * 4 + c] = data.getUint16(offset, true);
      } else {
        throw new Error('Le GLB de personnage a un type d’indice d’os non géré.');
      }
    }
  }
  return values;
}

function readIndices(
  json: GltfJson,
  bin: Uint8Array,
  accessorIndex: number | undefined
): Uint16Array | Uint32Array {
  if (accessorIndex === undefined) {
    throw new Error('Le GLB de personnage n’a pas d’indices.');
  }
  const accessor = json.accessors?.[accessorIndex];
  const view = json.bufferViews?.[accessor?.bufferView ?? -1];
  if (!accessor || !view) {
    throw new Error('Le GLB de personnage a des indices illisibles.');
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
  throw new Error('Le GLB de personnage a un type d’indice non géré.');
}

