import { readFileSync } from 'node:fs';
import { parseAnimBanque, parseSkinnedGlb } from '../src/mocup/blockout/skinnedGlb';

export const BODIES = [
  'corps-h-adulte',
  'corps-f-adulte',
  'corps-h-adolescent',
  'corps-f-adolescente',
  'corps-h-enfant',
  'corps-f-enfant',
  'corps-h-ancien',
  'corps-f-ancienne',
  'corps-awa',
  'corps-tor',
  'corps-f-nu',
  'corps-h-nu',
];

/** Ces deux-là ne se montrent plus : l’un donne encore ses gestes, l’autre ses os aux scripts. */
const RETIRED = ['corps-h-adulte', 'corps-f-adulte'];
export const SHOWN_BODIES = BODIES.filter((name) => !RETIRED.includes(name));

export function readBank(name: 'anim-banque' | 'anim-metiers' | 'anim-scenes' | 'anim-mixamo') {
  return parseAnimBanque(readModel(name));
}

export function readBody(name: string) {
  return parseSkinnedGlb(readModel(name));
}

function readModel(name: string): ArrayBuffer {
  const bytes = readFileSync(`public/models/${name}.glb`);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

/** Un corps du jeu auquel on ajoute des formes de visage nommées, comme Blender les exporte. */
export function withFaceShapes(name: string, shapes: readonly string[]): ArrayBuffer {
  const source = readModel(name);
  const view = new DataView(source);
  const jsonLength = view.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(source, 20, jsonLength)));
  const bin = new Uint8Array(source, 28 + jsonLength);
  const mesh = json.meshes[0];
  const position = json.accessors[mesh.primitives[0].attributes.POSITION];
  const size = position.count * 12;
  mesh.extras = { targetNames: shapes };
  mesh.primitives[0].targets = shapes.map((_, index) => {
    json.bufferViews.push({ buffer: 0, byteOffset: bin.byteLength + index * size, byteLength: size });
    json.accessors.push({ bufferView: json.bufferViews.length - 1, componentType: 5126, count: position.count, type: 'VEC3' });
    return { POSITION: json.accessors.length - 1 };
  });
  const text = new TextEncoder().encode(JSON.stringify(json));
  const padded = Math.ceil(text.byteLength / 4) * 4;
  const binLength = bin.byteLength + shapes.length * size;
  const glb = new Uint8Array(28 + padded + binLength).fill(0x20, 20, 20 + padded);
  const header = new DataView(glb.buffer);
  [0x46546c67, 2, glb.byteLength, padded, 0x4e4f534a].forEach((value, index) => header.setUint32(index * 4, value, true));
  glb.set(text, 20);
  header.setUint32(20 + padded, binLength, true);
  header.setUint32(24 + padded, 0x004e4942, true);
  glb.set(bin, 28 + padded);
  return glb.buffer;
}
