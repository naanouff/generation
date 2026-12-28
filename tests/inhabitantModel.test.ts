import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CAMP } from '../src/mocup/layout';
import {
  ADULT_GROUND_SINK,
  assembleCharacterClips,
  characterIdleClipForRole,
  characterModelForPerson,
  characterPlacement,
  characterScaleForModel,
} from '../src/mocup/blockout/inhabitantModels';
import { retargetClip, retargetIdleClip } from '../src/mocup/blockout/retargetIdleClip';
import { parseAnimBanque, parseSkinnedGlb } from '../src/mocup/blockout/skinnedGlb';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

describe('inhabitant body models', () => {
  it('replaces every blocking inhabitant with one of the six body models', () => {
    const models = CAMP.inhabitants.map((person) => characterModelForPerson(person)?.id);

    expect(CAMP.inhabitants).toHaveLength(6);
    expect(models).toEqual([
      'corps-f-adulte',
      'corps-h-adolescent',
      'corps-f-adolescente',
      'corps-h-adulte',
      'corps-h-enfant',
      'corps-f-enfant',
    ]);
    expect(characterModelForPerson(CAMP.inhabitants[3]!)?.url).toBe('/models/corps-h-adulte.glb');
    expect(characterModelForPerson(CAMP.inhabitants[5]!)?.url).toBe('/models/corps-f-enfant.glb');
  });

  it('stands each body on the former blocking spot and scales adolescents and children', () => {
    const adult = characterPlacement({
      groundY: 4.2,
      minY: 0,
      maxY: 1.9,
      x: -2.1,
      z: 1.6,
      yaw: 0.8,
      scale: characterScaleForModel('corps-h-adulte'),
    });
    const child = characterPlacement({
      groundY: 4.2,
      minY: 0,
      maxY: 1.9,
      x: 1.6,
      z: -1.1,
      yaw: 2.2,
      scale: characterScaleForModel('corps-h-enfant'),
    });

    expect(characterScaleForModel('corps-h-adulte')).toBe(1);
    expect(characterScaleForModel('corps-f-adulte')).toBe(1);
    expect(characterScaleForModel('corps-h-adolescent')).toBeCloseTo(0.9, 5);
    expect(characterScaleForModel('corps-f-adolescente')).toBeCloseTo(0.9, 5);
    expect(characterScaleForModel('corps-h-enfant')).toBeCloseTo(0.72, 5);
    expect(characterScaleForModel('corps-f-enfant')).toBeCloseTo(0.72, 5);
    expect(adult.scale).toBeCloseTo(1, 5);
    expect(adult.y).toBeCloseTo(4.2 - ADULT_GROUND_SINK, 5);
    expect(child.scale).toBeCloseTo(0.72, 5);
    expect(child.y + 0 * child.scale).toBeCloseTo(4.2 - ADULT_GROUND_SINK, 5);
    expect(adult.x).toBe(-2.1);
    expect(adult.z).toBe(1.6);
    expect(adult.yaw).toBe(0.8);
  });

  it('plays the male breathe clip on every character role', () => {
    expect(characterIdleClipForRole('woodcarrier')).toBe('Short_Breathe_and_Look_Around');
    expect(characterIdleClipForRole('hunter')).toBe('Short_Breathe_and_Look_Around');
    expect(characterIdleClipForRole('gatherer')).toBe('Short_Breathe_and_Look_Around');
    expect(characterIdleClipForRole('firekeeper')).toBe('Short_Breathe_and_Look_Around');
    expect(characterIdleClipForRole('child')).toBe('Short_Breathe_and_Look_Around');
  });

  it('keeps Walking and the retargeted idle on a body other than the adult male', () => {
    const idle = {
      name: 'Short_Breathe_and_Look_Around',
      channels: [],
      samplers: [],
    };
    const walk = {
      name: 'Walking',
      channels: [],
      samplers: [],
    };
    const clips = assembleCharacterClips('corps-f-adulte', [walk, { name: 'Running', channels: [], samplers: [] }], idle);

    expect(clips.map((clip) => clip.name)).toEqual(['Short_Breathe_and_Look_Around', 'Walking']);
  });

  it('retargets Attack onto a child bind, following the idle contract', () => {
    const bank = parseAnimBanque(readGlb('public/models/anim-banque.glb'));
    const child = parseSkinnedGlb(readGlb('public/models/corps-h-enfant.glb'));
    const attack = bank.clips.find((clip) => clip.name === 'Attack');
    expect(attack).toBeDefined();

    const retargeted = retargetClip(bank.nodes, attack!, child.nodes);
    const hips = retargeted.channels.find((channel) => {
      const node = child.nodes[channel.targetNodeIndex];
      return node?.name === 'Hips' && channel.path === 'translation';
    });
    const spine = retargeted.channels.find((channel) => {
      const node = child.nodes[channel.targetNodeIndex];
      return node?.name === 'Spine' && channel.path === 'rotation';
    });

    expect(retargeted.name).toBe('Attack');
    expect(hips).toBeDefined();
    expect(spine).toBeDefined();
    expect(retargeted.channels.every((channel) => channel.path !== 'scale')).toBe(true);
  });

  it('drops Hips rotation when retargeting a turn clip', () => {
    const bank = parseAnimBanque(readGlb('public/models/anim-banque.glb'));
    const child = parseSkinnedGlb(readGlb('public/models/corps-f-enfant.glb'));
    const turn = bank.clips.find((clip) => clip.name === 'Idle_Turn_Left');
    expect(turn).toBeDefined();
    expect(
      turn!.channels.some((channel) => bank.nodes[channel.targetNodeIndex]?.name === 'Hips' && channel.path === 'rotation')
    ).toBe(true);

    const retargeted = retargetClip(bank.nodes, turn!, child.nodes, { dropHipsRotation: true });
    expect(
      retargeted.channels.some(
        (channel) => child.nodes[channel.targetNodeIndex]?.name === 'Hips' && channel.path === 'rotation'
      )
    ).toBe(false);
  });

  it('assembles native Walking and the retargeted bank clips on a child body', () => {
    const idle = { name: 'Short_Breathe_and_Look_Around', channels: [], samplers: [] };
    const walk = { name: 'Walking', channels: [], samplers: [] };
    const attack = { name: 'Attack', channels: [], samplers: [] };
    const clips = assembleCharacterClips('corps-h-enfant', [walk], idle, [idle, attack]);

    expect(clips.map((clip) => clip.name)).toEqual(['Short_Breathe_and_Look_Around', 'Walking', 'Attack']);
  });

  it('retargets the male idle clip onto another skeleton by bone name', () => {
    const sourceNodes = [
      node('Hips', [0, 0.91, 0], [0, 0, 0, 1]),
      node('Spine', [0, 0.15, 0], [0, 0, 0, 1]),
    ];
    const targetNodes = [
      node('Spine', [0, 0.2, 0], [0.1, 0, 0, 0.995]),
      node('Hips', [0, 0.99, 0.02], [0, 0, 0, 1]),
    ];
    const clip = {
      name: 'Short_Breathe_and_Look_Around',
      channels: [
        { samplerIndex: 0, targetNodeIndex: 1, path: 'rotation' as const },
        { samplerIndex: 1, targetNodeIndex: 0, path: 'translation' as const },
        { samplerIndex: 2, targetNodeIndex: 1, path: 'translation' as const },
        { samplerIndex: 3, targetNodeIndex: 1, path: 'scale' as const },
      ],
      samplers: [
        {
          interpolation: 'LINEAR' as const,
          input: new Float32Array([0, 1]),
          output: new Float32Array([0, 0.2, 0, 0.98, 0, 0.3, 0, 0.95]),
        },
        {
          interpolation: 'LINEAR' as const,
          input: new Float32Array([0, 1]),
          output: new Float32Array([0, 0.86, -0.04, 0, 0.88, -0.02]),
        },
        {
          interpolation: 'LINEAR' as const,
          input: new Float32Array([0]),
          output: new Float32Array([0, 0.15, 0]),
        },
        {
          interpolation: 'LINEAR' as const,
          input: new Float32Array([0]),
          output: new Float32Array([1, 1, 1]),
        },
      ],
    };

    const retargeted = retargetIdleClip(sourceNodes, clip, targetNodes);
    const spineRotation = retargeted.channels.find((channel) => channel.path === 'rotation');
    const hipsTranslation = retargeted.channels.find((channel) => channel.path === 'translation');

    expect(retargeted.channels).toHaveLength(2);
    expect(spineRotation?.targetNodeIndex).toBe(0);
    expect(hipsTranslation?.targetNodeIndex).toBe(1);
    expect(hipsTranslation && retargeted.samplers[hipsTranslation.samplerIndex]?.output[1]).toBeCloseTo(
      0.94,
      5
    );
    expect(hipsTranslation && retargeted.samplers[hipsTranslation.samplerIndex]?.output[2]).toBeCloseTo(
      -0.02,
      5
    );
  });

  it('reads skin joints, weights and the named breathe clip from a GLB', () => {
    const parsed = parseSkinnedGlb(makeSkinnedGlb());
    const breathe = parsed.clips.find((clip) => clip.name === 'Short_Breathe_and_Look_Around');

    expect(parsed.jointIndices).toEqual([0, 1]);
    expect(parsed.inverseBindMatrices).toHaveLength(32);
    expect(parsed.skinVertexData.byteLength).toBe(parsed.vertexCount * 32);
    const skin = new DataView(parsed.skinVertexData);
    expect(skin.getUint32(0, true)).toBe(0);
    expect(skin.getUint32(4, true)).toBe(1);
    expect(skin.getFloat32(16, true)).toBeCloseTo(0.75, 5);
    expect(skin.getFloat32(20, true)).toBeCloseTo(0.25, 5);
    expect(breathe).toBeDefined();
    expect(breathe?.channels).toHaveLength(1);
    expect(breathe?.channels[0]?.path).toBe('rotation');
    expect(breathe?.samplers[0]?.interpolation).toBe('LINEAR');
    expect(breathe?.samplers[0]?.input[1]).toBeCloseTo(1, 5);
    expect(parsed.nodes[0]?.translation).toEqual([0, 0.9, 0]);
    expect(parsed.sceneRoots).toEqual([2]);
    expect(parsed.textureImage.mimeType).toBe('image/png');
    expect(parsed.textureImage.bytes.byteLength).toBeGreaterThan(8);
  });

  it('reads a WebP albedo from EXT_texture_webp', () => {
    const parsed = parseSkinnedGlb(makeSkinnedGlb({ webp: true }));

    expect(parsed.textureImage.mimeType).toBe('image/webp');
    expect(parsed.textureImage.bytes.byteLength).toBeGreaterThan(8);
  });
});

function readGlb(relative: string): ArrayBuffer {
  const bytes = readFileSync(join(ROOT, relative));
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

function node(
  name: string,
  translation: [number, number, number],
  rotation: [number, number, number, number]
) {
  return {
    name,
    children: [] as number[],
    translation,
    rotation,
    scale: [1, 1, 1] as [number, number, number],
  };
}

function makeSkinnedGlb(overrides?: { webp?: boolean }): ArrayBuffer {
  const positions = new Float32Array([-0.2, 0, 0, 0.2, 0, 0, 0, 1.8, 0]);
  const normals = new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]);
  const uvs = new Float32Array([0, 0, 1, 0, 0.5, 1]);
  const joints = new Uint8Array([0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0]);
  const weights = new Float32Array([0.75, 0.25, 0, 0, 0.6, 0.4, 0, 0, 1, 0, 0, 0]);
  const indices = new Uint16Array([0, 1, 2]);
  const ibm = new Float32Array(32);
  ibm[0] = 1;
  ibm[5] = 1;
  ibm[10] = 1;
  ibm[15] = 1;
  ibm[16] = 1;
  ibm[21] = 1;
  ibm[26] = 1;
  ibm[31] = 1;
  const times = new Float32Array([0, 1]);
  const rotations = new Float32Array([0, 0, 0, 1, 0, 0.70710677, 0, 0.70710677]);
  const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const webp = Uint8Array.from([
    0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
  ]);
  const image = overrides?.webp ? webp : png;

  const parts = [positions, normals, uvs, joints, weights, indices, ibm, times, rotations, image];
  const bin = concatBytes(parts);
  let offset = 0;
  const views = parts.map((part) => {
    const view = { byteOffset: offset, byteLength: part.byteLength };
    offset += part.byteLength;
    return view;
  });

  const json = {
    asset: { version: '2.0' },
    buffers: [{ byteLength: bin.byteLength }],
    bufferViews: views.map((view) => ({ buffer: 0, ...view })),
    accessors: [
      { bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' },
      { bufferView: 1, componentType: 5126, count: 3, type: 'VEC3' },
      { bufferView: 2, componentType: 5126, count: 3, type: 'VEC2' },
      { bufferView: 3, componentType: 5121, count: 3, type: 'VEC4' },
      { bufferView: 4, componentType: 5126, count: 3, type: 'VEC4' },
      { bufferView: 5, componentType: 5123, count: 3, type: 'SCALAR' },
      { bufferView: 6, componentType: 5126, count: 2, type: 'MAT4' },
      { bufferView: 7, componentType: 5126, count: 2, type: 'SCALAR' },
      { bufferView: 8, componentType: 5126, count: 2, type: 'VEC4' },
    ],
    extensionsUsed: overrides?.webp ? ['EXT_texture_webp'] : undefined,
    images: [{ mimeType: overrides?.webp ? 'image/webp' : 'image/png', bufferView: 9 }],
    textures: overrides?.webp
      ? [{ extensions: { EXT_texture_webp: { source: 0 } } }]
      : [{ source: 0 }],
    materials: [
      {
        doubleSided: true,
        pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0 },
      },
    ],
    meshes: [
      {
        primitives: [
          {
            attributes: {
              POSITION: 0,
              NORMAL: 1,
              TEXCOORD_0: 2,
              JOINTS_0: 3,
              WEIGHTS_0: 4,
            },
            indices: 5,
            material: 0,
          },
        ],
      },
    ],
    skins: [{ joints: [0, 1], inverseBindMatrices: 6, skeleton: 2 }],
    nodes: [
      { name: 'Hips', translation: [0, 0.9, 0] },
      { name: 'Spine' },
      { name: 'Armature', children: [3, 0] },
      { name: 'model', mesh: 0, skin: 0 },
    ],
    scenes: [{ nodes: [2] }],
    scene: 0,
    animations: [
      {
        name: 'Short_Breathe_and_Look_Around',
        samplers: [{ input: 7, output: 8, interpolation: 'LINEAR' }],
        channels: [{ sampler: 0, target: { node: 1, path: 'rotation' } }],
      },
    ],
  };

  return packGlb(json, bin);
}

function concatBytes(parts: Array<Float32Array | Uint16Array | Uint8Array>): Uint8Array {
  const views = parts.map((part) => new Uint8Array(part.buffer, part.byteOffset, part.byteLength));
  const out = new Uint8Array(views.reduce((sum, view) => sum + view.byteLength, 0));
  let offset = 0;
  for (const view of views) {
    out.set(view, offset);
    offset += view.byteLength;
  }
  return out;
}

function packGlb(json: object, bin: Uint8Array): ArrayBuffer {
  const jsonBytes = new TextEncoder().encode(JSON.stringify(json));
  const jsonPad = (4 - (jsonBytes.byteLength % 4)) % 4;
  const binPad = (4 - (bin.byteLength % 4)) % 4;
  const jsonChunk = jsonBytes.byteLength + jsonPad;
  const binChunk = bin.byteLength + binPad;
  const total = 12 + 8 + jsonChunk + 8 + binChunk;
  const out = new ArrayBuffer(total);
  const view = new DataView(out);
  const bytes = new Uint8Array(out);

  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, total, true);
  view.setUint32(12, jsonChunk, true);
  view.setUint32(16, 0x4e4f534a, true);
  bytes.set(jsonBytes, 20);
  for (let i = 0; i < jsonPad; i += 1) bytes[20 + jsonBytes.byteLength + i] = 0x20;

  const binHeader = 20 + jsonChunk;
  view.setUint32(binHeader, binChunk, true);
  view.setUint32(binHeader + 4, 0x004e4942, true);
  bytes.set(bin, binHeader + 8);
  return out;
}
