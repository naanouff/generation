import type { SkinnedGlbClip, SkinnedGlbNode } from './skinnedGlb';
import { bonePosition } from './sleepClip';

/** Hauteur la plus basse de chaque articulation : l’épaisseur de chair qu’elle a sous elle. */
export const JOINT_CLEARANCE: ReadonlyArray<readonly [bone: string, meters: number]> = [
  ['LeftLeg', 0.05],
  ['RightLeg', 0.05],
  ['LeftFoot', 0.04],
  ['RightFoot', 0.04],
  ['LeftToeBase', 0],
  ['RightToeBase', 0],
];

/**
 * Un geste accroupi ou assis filmé sur un autre corps : ses jambes n’ont pas la même longueur.
 * Le bassin remonte, image par image, de ce qui passerait sous le sol. Il ne descend jamais.
 */
export function aboveGround(clip: SkinnedGlbClip, nodes: readonly SkinnedGlbNode[]): SkinnedGlbClip {
  const hips = nodes.findIndex((node) => node.name === 'Hips');
  const moved = clip.channels.find((channel) => channel.targetNodeIndex === hips && channel.path === 'translation');
  if (!moved) return clip;
  const sampler = clip.samplers[moved.samplerIndex]!;
  if (clip.samplers.some(({ input }) => input.length !== sampler.input.length)) {
    throw new Error(`Le geste ${clip.name} n’a pas une pose complète par image.`);
  }
  const output = new Float32Array(sampler.output);
  for (let frame = 0; frame < sampler.input.length; frame += 1) {
    const missing = JOINT_CLEARANCE.map(([bone, height]) => height - bonePosition(nodes, clip, bone, frame)[1]!);
    output[frame * 3 + 1]! += Math.max(0, ...missing);
  }
  return { ...clip, samplers: clip.samplers.map((entry) => (entry === sampler ? { ...entry, output } : entry)) };
}
