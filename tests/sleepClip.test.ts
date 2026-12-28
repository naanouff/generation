import { readFileSync } from 'node:fs';
import { quat, vec3 } from 'gl-matrix';
import { describe, expect, it } from 'vitest';
import { buildSleepClip } from '../src/mocup/blockout/sleepClip';
import { parseSkinnedGlb, type SkinnedGlbClip, type SkinnedGlbNode } from '../src/mocup/blockout/skinnedGlb';

const BODIES = ['corps-h-adulte', 'corps-f-adulte', 'corps-f-enfant'];

describe('sleeping on the ground', () => {
  it.each(BODIES)('lays %s down on the side, close to the ground, knees bent', (body) => {
    const bytes = readFileSync(`public/models/${body}.glb`);
    const parsed = parseSkinnedGlb(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
    );
    const clip = buildSleepClip(parsed.nodes, parsed.clips[0]!);
    const at = (bone: string) => bonePosition(parsed.nodes, clip, bone);

    for (const bone of ['Head', 'Hips', 'LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot', 'LeftHand', 'RightHand']) {
      expect(at(bone)[1], bone).toBeLessThan(0.6);
      expect(at(bone)[1], bone).toBeGreaterThan(-0.05);
    }
    expect(Math.abs(at('Head')[0] - at('Hips')[0])).toBeGreaterThan(0.25);
    expect(at('LeftLeg')[2]).toBeGreaterThan(at('Hips')[2] + 0.15);
    expect(at('LeftFoot')[2]).toBeLessThan(at('LeftLeg')[2]);
  });
});

function bonePosition(nodes: readonly SkinnedGlbNode[], clip: SkinnedGlbClip, bone: string): vec3 {
  const value = (index: number, path: string, fallback: ArrayLike<number>): number[] => {
    const channel = clip.channels.find((entry) => entry.targetNodeIndex === index && entry.path === path);
    const size = path === 'rotation' ? 4 : 3;
    return Array.from(channel ? clip.samplers[channel.samplerIndex]!.output.slice(0, size) : (fallback as number[]));
  };
  let index = nodes.findIndex((node) => node.name === bone);
  const point = vec3.create();
  while (index >= 0) {
    const node = nodes[index]!;
    const rotation = value(index, 'rotation', node.rotation) as unknown as quat;
    vec3.transformQuat(point, point, rotation);
    vec3.add(point, point, value(index, 'translation', node.translation) as unknown as vec3);
    const child = index;
    index = nodes.findIndex((entry) => entry.children.includes(child));
  }
  return point;
}
