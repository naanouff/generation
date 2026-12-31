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
];

export function readBank(name: 'anim-banque' | 'anim-metiers' | 'anim-scenes') {
  return parseAnimBanque(readModel(name));
}

export function readBody(name: string) {
  return parseSkinnedGlb(readModel(name));
}

function readModel(name: string): ArrayBuffer {
  const bytes = readFileSync(`public/models/${name}.glb`);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}
