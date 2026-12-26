import { describe, expect, it } from 'vitest';
import { CAMP } from '../src/mocup/layout';
import {
  HUT_GROUND_SINK,
  HUT_WORLD_HEIGHT,
  hutModelForShelter,
  hutPlacement,
} from '../src/mocup/blockout/hutModels';
import { parseHutGlb } from '../src/mocup/blockout/hutGlb';

describe('camp hut models', () => {
  it('places the left, right and back r8 hut models on the three shelters', () => {
    expect(CAMP.shelters).toHaveLength(3);
    expect(hutModelForShelter(0).id).toBe('r8-h1');
    expect(hutModelForShelter(1).id).toBe('r8-h3');
    expect(hutModelForShelter(2).id).toBe('r8-h2');
    expect(hutModelForShelter(0).url).toBe('/models/r8-h1-hutte-gauche.glb');
    expect(hutModelForShelter(1).url).toBe('/models/r8-h3-hutte-droite.glb');
    expect(hutModelForShelter(2).url).toBe('/models/r8-h2-hutte-fond.glb');
  });

  it('reads a Y-up textured hut mesh from a GLB and keeps its height on Y', () => {
    const parsed = parseHutGlb(makeHutGlb());

    expect(parsed.vertexCount).toBe(3);
    expect(parsed.indexCount).toBe(3);
    expect(parsed.indices).toBeInstanceOf(Uint32Array);
    expect(parsed.max[1] - parsed.min[1]).toBeGreaterThan(parsed.max[0] - parsed.min[0]);
    expect(parsed.max[1] - parsed.min[1]).toBeGreaterThan(parsed.max[2] - parsed.min[2]);
    expect(parsed.uvs).toHaveLength(6);
    expect(parsed.textureImage.bytes.byteLength).toBeGreaterThan(8);
    expect(parsed.textureImage.mimeType).toBe('image/png');
    expect(parsed.doubleSided).toBe(true);
  });

  it('reads a WebP albedo from EXT_texture_webp', () => {
    const parsed = parseHutGlb(makeHutGlb({ webp: true }));

    expect(parsed.textureImage.mimeType).toBe('image/webp');
    expect(parsed.textureImage.bytes.byteLength).toBeGreaterThan(8);
  });

  it('stands a hut whose GLB node carries the export rotation', () => {
    const parsed = parseHutGlb(
      makeHutGlb({
        positions: [-0.4, 0.2, 0.5, 0.4, 0.2, 0.5, 0, 0, -0.5],
        normals: [0, 0, 1, 0, 0, 1, 0, 0, -1],
        rotation: [0.7071068286895752, 0, 0, 0.7071068286895752],
      })
    );

    expect(parsed.max[1] - parsed.min[1]).toBeGreaterThan(parsed.max[2] - parsed.min[2]);
    expect(parsed.max[1]).toBeGreaterThan(0.4);
    expect(parsed.min[1]).toBeLessThan(-0.4);
    expect(parsed.vertices[2 * 20 + 8]).toBeGreaterThan(0.9);
  });

  it('stands each hut on the ground at the blocking shelter height', () => {
    const pose = hutPlacement({
      groundY: 4.2,
      minY: -0.5,
      maxY: 0.5,
      x: -4.2,
      z: -2.4,
      yaw: 0.4,
    });

    expect(pose.scale).toBeCloseTo(HUT_WORLD_HEIGHT, 5);
    expect(pose.y).toBeCloseTo(4.2 + HUT_WORLD_HEIGHT * 0.5 - HUT_GROUND_SINK, 5);
    expect(pose.x).toBe(-4.2);
    expect(pose.z).toBe(-2.4);
    expect(pose.yaw).toBe(0.4);
  });

  it('sinks each hut a little into the ground', () => {
    const groundY = 4.2;
    const minY = -0.5;
    const pose = hutPlacement({
      groundY,
      minY,
      maxY: 0.5,
      x: -4.2,
      z: -2.4,
      yaw: 0.4,
    });
    const baseY = pose.y + minY * pose.scale;

    expect(HUT_GROUND_SINK).toBeGreaterThan(0.03);
    expect(HUT_GROUND_SINK).toBeLessThan(0.12);
    expect(baseY).toBeCloseTo(groundY - HUT_GROUND_SINK, 5);
  });
});

function makeHutGlb(overrides?: {
  positions?: number[];
  normals?: number[];
  rotation?: [number, number, number, number];
  webp?: boolean;
}): ArrayBuffer {
  const positions = new Float32Array(
    overrides?.positions ?? [-0.4, -0.5, 0.2, 0.4, -0.5, 0.2, 0, 0.5, 0]
  );
  const normals = new Float32Array(overrides?.normals ?? [0, 0, 1, 0, 0, 1, 0, 0, 1]);
  const uvs = new Float32Array([0, 0, 1, 0, 0.5, 1]);
  const indices = new Uint16Array([0, 1, 2]);
  const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const webp = Uint8Array.from([
    0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
  ]);
  const image = overrides?.webp ? webp : png;

  const bin = concatBytes(
    positions,
    normals,
    uvs,
    indices,
    image
  );

  const json = {
    asset: { version: '2.0' },
    extensionsUsed: overrides?.webp ? ['EXT_texture_webp'] : undefined,
    buffers: [{ byteLength: bin.byteLength }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: positions.byteLength },
      { buffer: 0, byteOffset: positions.byteLength, byteLength: normals.byteLength },
      {
        buffer: 0,
        byteOffset: positions.byteLength + normals.byteLength,
        byteLength: uvs.byteLength,
      },
      {
        buffer: 0,
        byteOffset: positions.byteLength + normals.byteLength + uvs.byteLength,
        byteLength: indices.byteLength,
      },
      {
        buffer: 0,
        byteOffset:
          positions.byteLength + normals.byteLength + uvs.byteLength + indices.byteLength,
        byteLength: image.byteLength,
      },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' },
      { bufferView: 1, componentType: 5126, count: 3, type: 'VEC3' },
      { bufferView: 2, componentType: 5126, count: 3, type: 'VEC2' },
      { bufferView: 3, componentType: 5123, count: 3, type: 'SCALAR' },
    ],
    images: [{ mimeType: overrides?.webp ? 'image/webp' : 'image/png', bufferView: 4 }],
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
            attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 },
            indices: 3,
            material: 0,
          },
        ],
      },
    ],
    nodes: [
      overrides?.rotation ? { mesh: 0, rotation: overrides.rotation } : { mesh: 0 },
    ],
    scenes: [{ nodes: [0] }],
    scene: 0,
  };

  return packGlb(json, bin);
}

function concatBytes(...parts: Array<Float32Array | Uint16Array | Uint8Array>): Uint8Array {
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
