import { quat } from 'gl-matrix';
import type { SkinnedGlbClip, SkinnedGlbNode } from './skinnedGlb';

export const LOOP_RETURN_SECONDS = 0.45;

/**
 * Un geste de métier filmé une seule fois : la dernière pose rejoint la première, pour tourner en
 * boucle sans saut, et le bassin est ramené sur l’habitant, que le clip éloignait de son poste.
 */
export function loopWorkClip(clip: SkinnedGlbClip, nodes: readonly SkinnedGlbNode[]): SkinnedGlbClip {
  const hips = nodes.findIndex((node) => node.name === 'Hips');
  const samplers = clip.samplers.map((sampler, index) => {
    const channel = clip.channels.find((entry) => entry.samplerIndex === index);
    const width = channel?.path === 'rotation' ? 4 : 3;
    const input = new Float32Array(sampler.input.length + 1);
    input.set(sampler.input);
    input[sampler.input.length] = sampler.input[sampler.input.length - 1]! + LOOP_RETURN_SECONDS;
    const output = new Float32Array(sampler.output.length + width);
    output.set(sampler.output);
    output.set(sampler.output.subarray(0, width), sampler.output.length);
    if (channel?.path === 'translation' && channel.targetNodeIndex === hips) {
      centreOnBody(output, nodes[hips]!.translation);
    }
    return { ...sampler, input, output };
  });
  return { ...clip, samplers };
}

const SEAM_SECONDS = 0.25;

/** Une marche dont la dernière pose ne rejoint pas la première : l’écart se rattrape sur la fin du clip. */
export function closeLoop(clip: SkinnedGlbClip): SkinnedGlbClip {
  const samplers = clip.samplers.map((sampler, index) => {
    const channel = clip.channels.find((entry) => entry.samplerIndex === index);
    if (channel?.path !== 'rotation') return sampler;
    const { input } = sampler;
    const output = new Float32Array(sampler.output);
    const end = input[input.length - 1]!;
    const gap = quat.multiply(
      quat.create(),
      keyAt(output, 0),
      quat.conjugate(quat.create(), keyAt(output, input.length - 1))
    );
    quat.normalize(gap, gap);
    for (let key = 0; key < input.length; key += 1) {
      const share = 1 - (end - input[key]!) / SEAM_SECONDS;
      if (share <= 0) continue;
      const partial = quat.slerp(quat.create(), quat.create(), gap, share);
      output.set(quat.multiply(partial, partial, keyAt(output, key)), key * 4);
    }
    return { ...sampler, output };
  });
  return { ...clip, samplers };
}

function keyAt(output: Float32Array, key: number): quat {
  return quat.clone(output.subarray(key * 4, key * 4 + 4) as unknown as quat);
}

function centreOnBody(output: Float32Array, rest: readonly [number, number, number]): void {
  const keys = output.length / 3;
  for (const axis of [0, 2] as const) {
    let sum = 0;
    for (let key = 0; key < keys; key += 1) sum += output[key * 3 + axis]!;
    const drift = sum / keys - rest[axis];
    for (let key = 0; key < keys; key += 1) output[key * 3 + axis] = output[key * 3 + axis]! - drift;
  }
}
