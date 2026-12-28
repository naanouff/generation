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

function centreOnBody(output: Float32Array, rest: readonly [number, number, number]): void {
  const keys = output.length / 3;
  for (const axis of [0, 2] as const) {
    let sum = 0;
    for (let key = 0; key < keys; key += 1) sum += output[key * 3 + axis]!;
    const drift = sum / keys - rest[axis];
    for (let key = 0; key < keys; key += 1) output[key * 3 + axis] = output[key * 3 + axis]! - drift;
  }
}
