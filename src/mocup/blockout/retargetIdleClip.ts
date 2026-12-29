import { quat } from 'gl-matrix';
import type { SkinnedGlbClip, SkinnedGlbNode } from './skinnedGlb';

export function retargetIdleClip(
  sourceNodes: readonly SkinnedGlbNode[],
  clip: SkinnedGlbClip,
  targetNodes: readonly SkinnedGlbNode[]
): SkinnedGlbClip {
  return retargetClip(sourceNodes, clip, targetNodes);
}

export function retargetClip(
  sourceNodes: readonly SkinnedGlbNode[],
  clip: SkinnedGlbClip,
  targetNodes: readonly SkinnedGlbNode[],
  options: { dropHipsRotation?: boolean } = {}
): SkinnedGlbClip {
  const targetIndexByName = new Map(targetNodes.map((node, index) => [node.name, index]));
  const channels: SkinnedGlbClip['channels'] = [];
  const samplers: SkinnedGlbClip['samplers'] = [];

  for (const channel of clip.channels) {
    if (channel.path !== 'rotation' && channel.path !== 'translation') continue;
    const sourceNode = sourceNodes[channel.targetNodeIndex];
    const targetIndex =
      sourceNode === undefined ? undefined : targetIndexByName.get(sourceNode.name);
    const targetNode = targetIndex === undefined ? undefined : targetNodes[targetIndex];
    const sampler = clip.samplers[channel.samplerIndex];
    if (!sourceNode || targetIndex === undefined || !targetNode || !sampler) continue;
    if (channel.path === 'translation' && sourceNode.name !== 'Hips') continue;
    if (options.dropHipsRotation && channel.path === 'rotation' && sourceNode.name === 'Hips') continue;

    channels.push({
      samplerIndex: samplers.length,
      targetNodeIndex: targetIndex,
      path: channel.path,
    });
    samplers.push({
      interpolation: sampler.interpolation,
      input: sampler.input,
      output:
        channel.path === 'rotation'
          ? retargetRotations(sourceNode.rotation, targetNode.rotation, sampler.output)
          : retargetHipsTranslations(sourceNode.translation, targetNode.translation, sampler.output),
    });
  }

  return { name: clip.name, channels, samplers };
}

function retargetRotations(
  sourceBind: readonly [number, number, number, number],
  targetBind: readonly [number, number, number, number],
  output: Float32Array
): Float32Array {
  const sourceBindQuat = quat.fromValues(sourceBind[0], sourceBind[1], sourceBind[2], sourceBind[3]);
  const targetBindQuat = quat.fromValues(targetBind[0], targetBind[1], targetBind[2], targetBind[3]);
  const inverseSourceBind = quat.invert(quat.create(), sourceBindQuat) ?? quat.create();
  const retargeted = new Float32Array(output.length);
  const sourceAnim = quat.create();
  const targetAnim = quat.create();

  for (let i = 0; i < output.length; i += 4) {
    quat.set(sourceAnim, output[i]!, output[i + 1]!, output[i + 2]!, output[i + 3]!);
    quat.multiply(targetAnim, inverseSourceBind, sourceAnim);
    quat.multiply(targetAnim, targetBindQuat, targetAnim);
    quat.normalize(targetAnim, targetAnim);
    retargeted[i] = targetAnim[0]!;
    retargeted[i + 1] = targetAnim[1]!;
    retargeted[i + 2] = targetAnim[2]!;
    retargeted[i + 3] = targetAnim[3]!;
  }
  return retargeted;
}

function retargetHipsTranslations(
  sourceBind: readonly [number, number, number],
  targetBind: readonly [number, number, number],
  output: Float32Array
): Float32Array {
  const retargeted = new Float32Array(output.length);
  for (let i = 0; i < output.length; i += 3) {
    retargeted[i] = targetBind[0] + (output[i]! - sourceBind[0]);
    retargeted[i + 1] = targetBind[1] + (output[i + 1]! - sourceBind[1]);
    retargeted[i + 2] = targetBind[2] + (output[i + 2]! - sourceBind[2]);
  }
  return retargeted;
}
