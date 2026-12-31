import { quat, vec3 } from 'gl-matrix';
import { KNEEL_CLIP, SIT_CLIP } from '../../gameView/inhabitantClip';
import type { SkinnedGlbClip, SkinnedGlbNode } from './skinnedGlb';

const BREATH_SECONDS = 4.5;
/** Hauteur de l’os le plus bas : l’épaisseur d’un dos posé au sol. */
const BACK_THICKNESS = 0.1;

/** Couché sur le dos : le clip filmé, posé au ras du sol pour ce corps et ralenti au rythme du sommeil. */
export function groundSleepClip(clip: SkinnedGlbClip, nodes: readonly SkinnedGlbNode[]): SkinnedGlbClip {
  const lift = BACK_THICKNESS - lowestTorsoBone(clip, nodes);
  const hips = hipsIndex(nodes);
  const last = Math.max(...clip.samplers.map((sampler) => sampler.input[sampler.input.length - 1] ?? 0));
  const samplers = clip.samplers.map((sampler, index) => {
    const lifted = clip.channels.some(
      (channel) =>
        channel.samplerIndex === index && channel.path === 'translation' && channel.targetNodeIndex === hips
    );
    return {
      interpolation: sampler.interpolation,
      input: sampler.input.map((time) => (time / Math.max(last, 1e-4)) * BREATH_SECONDS),
      output: lifted ? sampler.output.map((value, at) => (at % 3 === 1 ? value + lift : value)) : sampler.output,
    };
  });
  return { name: clip.name, channels: clip.channels, samplers };
}

/** À genoux, immobile : la première étape entre debout et couché. */
export function kneelClip(crouch: SkinnedGlbClip): SkinnedGlbClip {
  return { ...heldClip(crouch), name: KNEEL_CLIP };
}

const SIDEWAYS = vec3.fromValues(1, 0, 0);

/** Du dos à l’assise, en degrés dans le repère du corps : le buste monte, les genoux se plient. */
const SIT_UP: ReadonlyArray<readonly [bone: string, degrees: number]> = [
  ['Spine02', 45],
  ['Spine01', 30],
  ['Spine', 20],
  ['Head', 12],
  ['LeftUpLeg', -48],
  ['LeftLeg', 110],
  ['RightUpLeg', -40],
  ['RightLeg', 96],
];

/** Assis par terre, tiré de la pose couchée : le bassin ne quitte pas le sol quand on s’allonge. */
export function sitClip(sleep: SkinnedGlbClip, nodes: readonly SkinnedGlbNode[]): SkinnedGlbClip {
  const clip = { ...heldClip(sleep), name: SIT_CLIP };
  const rotationOf = (index: number): Float32Array | undefined => {
    const channel = clip.channels.find((entry) => entry.targetNodeIndex === index && entry.path === 'rotation');
    return channel && clip.samplers[channel.samplerIndex]!.output;
  };
  const local = (index: number): quat =>
    quat.clone((rotationOf(index)?.subarray(0, 4) ?? nodes[index]!.rotation) as unknown as quat);
  const parentOf = (index: number): number => nodes.findIndex((node) => node.children.includes(index));

  for (const [bone, degrees] of SIT_UP) {
    const index = nodes.findIndex((node) => node.name === bone);
    const output = rotationOf(index);
    if (!output) throw new Error(`Le sommeil n’anime pas l’os ${bone}.`);
    const parent = quat.create();
    for (let at = parentOf(index); at >= 0; at = parentOf(at)) quat.multiply(parent, local(at), parent);
    const axis = vec3.transformQuat(vec3.create(), SIDEWAYS, quat.conjugate(quat.create(), parent));
    const turned = quat.setAxisAngle(quat.create(), axis, (degrees * Math.PI) / 180);
    quat.multiply(turned, turned, local(index));
    output.set([...turned, ...turned]);
  }
  return clip;
}

function heldClip(clip: SkinnedGlbClip): SkinnedGlbClip {
  return {
    name: clip.name,
    channels: clip.channels,
    samplers: clip.samplers.map((sampler, index) => {
      const width = clip.channels.find((channel) => channel.samplerIndex === index)?.path === 'rotation' ? 4 : 3;
      const first = sampler.output.slice(0, width);
      return {
        interpolation: 'LINEAR' as const,
        input: new Float32Array([0, 1]),
        output: new Float32Array([...first, ...first]),
      };
    }),
  };
}

function lowestTorsoBone(clip: SkinnedGlbClip, nodes: readonly SkinnedGlbNode[]): number {
  const bones = ['Hips', 'Spine', 'Spine01', 'Spine02', 'neck', 'Head'];
  return Math.min(...bones.map((bone) => bonePosition(nodes, clip, bone)[1]!));
}

/** Position d’un os sur une image du clip, la première par défaut, dans le repère du corps. */
export function bonePosition(
  nodes: readonly SkinnedGlbNode[],
  clip: SkinnedGlbClip,
  bone: string,
  frame = 0
): vec3 {
  const posed = (index: number, path: 'rotation' | 'translation'): ArrayLike<number> => {
    const channel = clip.channels.find((entry) => entry.targetNodeIndex === index && entry.path === path);
    const size = path === 'rotation' ? 4 : 3;
    return channel ? clip.samplers[channel.samplerIndex]!.output.subarray(frame * size, (frame + 1) * size) : nodes[index]![path];
  };
  const point = vec3.create();
  let index = nodes.findIndex((node) => node.name === bone);
  while (index >= 0) {
    vec3.multiply(point, point, nodes[index]!.scale as unknown as vec3);
    vec3.transformQuat(point, point, posed(index, 'rotation') as unknown as quat);
    vec3.add(point, point, posed(index, 'translation') as unknown as vec3);
    const child = index;
    index = nodes.findIndex((entry) => entry.children.includes(child));
  }
  return point;
}

function hipsIndex(nodes: readonly SkinnedGlbNode[]): number {
  const hips = nodes.findIndex((node) => node.name === 'Hips');
  if (hips < 0) throw new Error('Le squelette du personnage n’a pas de bassin.');
  return hips;
}
