import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseAnimBanque } from '../src/mocup/blockout/skinnedGlb';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = join(ROOT, 'documentation', 'mocup', 'models', 'friendly-3d-character-animate.glb');
const RUNTIME = join(ROOT, 'public', 'models', 'anim-banque.glb');

const PLAYED_CLIPS = [
  'Casual_Walk',
  'Walking_Woman',
  'Skip_Forward',
  'Injured_Walk',
  'Running',
  'Run_02',
  'Run_03',
  'Idle_Turn_Left',
  'Idle_Turn_Right',
  'Idle_3',
  'Idle_4',
  'Idle_7',
  'Idle_9',
  'Long_Breathe_and_Look_Around',
  'Short_Breathe_and_Look_Around',
  'Attack',
  'Collect_Object',
  'Pull_Radish',
  'Archery_Shot',
] as const;

const OMITTED_CLIPS = [
  'Confident_Strut',
  'Proud_Strut',
  'run_fast_5_inplace',
  'Limping_Walk',
  'run_fast_5',
  'Walk_Turn_Left',
  'Walk_Turn_Right',
  'Walk_Turn_Right_Idle_Style',
  'Run_Turn_Right',
  'Weapon_Combo_2',
  'Standard_Forward_Charge_inplace',
] as const;

describe('runtime animation bank', () => {
  it('keeps the source Friendly rig in the documentation models folder', () => {
    const bytes = readFileSync(SOURCE);
    expect(bytes.byteLength).toBeGreaterThan(1_000_000);
  });

  it('keeps the played clips, has no Friendly mesh, and omits root-motion clips', () => {
    const json = readGlbJson(RUNTIME);
    const clipNames = (json.animations ?? []).map((animation) => animation.name ?? '');

    expect(json.meshes ?? []).toHaveLength(0);
    expect(json.images ?? []).toHaveLength(0);
    expect(json.textures ?? []).toHaveLength(0);
    expect(clipNames).toEqual([...PLAYED_CLIPS]);
    for (const name of OMITTED_CLIPS) {
      expect(clipNames).not.toContain(name);
    }
  });

  it('parses bank clips and nodes without requiring a mesh', () => {
    const parsed = parseAnimBanque(readArrayBuffer(RUNTIME));

    expect(parsed.nodes.some((node) => node.name === 'Hips')).toBe(true);
    expect(parsed.clips.map((clip) => clip.name)).toEqual([...PLAYED_CLIPS]);
    expect(parsed.clips.every((clip) => clip.channels.length > 0)).toBe(true);
  });
});

function readArrayBuffer(path: string): ArrayBuffer {
  const bytes = readFileSync(path);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

function readGlbJson(path: string): {
  meshes?: unknown[];
  images?: unknown[];
  textures?: unknown[];
  animations?: Array<{ name?: string }>;
} {
  const bytes = readFileSync(path);
  const jsonLength = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(12, true);
  return JSON.parse(bytes.subarray(20, 20 + jsonLength).toString()) as {
    meshes?: unknown[];
    images?: unknown[];
    textures?: unknown[];
    animations?: Array<{ name?: string }>;
  };
}
