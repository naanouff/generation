import { quat, vec3 } from 'gl-matrix';
import { SLEEP_CLIP } from '../../gameView/inhabitantClip';
import type { SkinnedGlbClip, SkinnedGlbNode } from './skinnedGlb';

const BREATH_SECONDS = 4;
const SIDE_HEIGHT = 0.17;
const DEGREE = Math.PI / 180;

const RIGHT_AXIS = vec3.fromValues(1, 0, 0);
const FRONT_AXIS = vec3.fromValues(0, 0, 1);

/** Rotations dans le repère du corps debout, en degrés, du parent vers l’enfant. */
const CURL: ReadonlyArray<readonly [bone: string, degrees: number, axis?: vec3]> = [
  ['Spine02', 10],
  ['Spine', 10],
  ['neck', 8],
  ['Head', 8],
  ['LeftUpLeg', -62],
  ['LeftLeg', 82],
  ['RightUpLeg', -48],
  ['RightLeg', 70],
  ['LeftArm', -28, FRONT_AXIS],
  ['LeftArm', -52],
  ['LeftForeArm', -75],
  ['RightArm', -68],
  ['RightForeArm', -85],
];

const LAY_ON_SIDE = quat.setAxisAngle(quat.create(), [0, 0, 1], -90 * DEGREE);

/** Corps couché sur le côté, en chien de fusil, tiré de la première image d’une attente debout. */
export function buildSleepClip(nodes: readonly SkinnedGlbNode[], stand: SkinnedGlbClip): SkinnedGlbClip {
  const local = nodes.map((node) => quat.clone(node.rotation as unknown as quat));
  for (const channel of stand.channels) {
    if (channel.path !== 'rotation') continue;
    const first = stand.samplers[channel.samplerIndex]?.output;
    if (first && local[channel.targetNodeIndex]) {
      quat.set(local[channel.targetNodeIndex]!, first[0]!, first[1]!, first[2]!, first[3]!);
    }
  }
  const parents = parentIndices(nodes);
  for (const [bone, degrees, axis = RIGHT_AXIS] of CURL) {
    const index = nodes.findIndex((node) => node.name === bone);
    if (index < 0) continue;
    turnInBodySpace(local, parents, index, degrees, axis);
  }

  const hips = nodes.findIndex((node) => node.name === 'Hips');
  if (hips < 0) throw new Error('Le squelette du personnage n’a pas de bassin.');
  quat.multiply(local[hips]!, LAY_ON_SIDE, local[hips]!);

  const samplers: SkinnedGlbClip['samplers'] = [];
  const channels: SkinnedGlbClip['channels'] = [];
  const hold = (targetNodeIndex: number, path: 'rotation' | 'translation', output: Float32Array): void => {
    channels.push({ samplerIndex: samplers.length, targetNodeIndex, path });
    samplers.push({
      interpolation: 'LINEAR',
      input: new Float32Array([0, BREATH_SECONDS / 2, BREATH_SECONDS]),
      output,
    });
  };
  const chest = nodes.findIndex((node) => node.name === 'Spine01');
  for (const [index, rotation] of local.entries()) {
    const breath = quat.clone(rotation);
    if (index === chest) quat.rotateX(breath, breath, -2.5 * DEGREE);
    hold(index, 'rotation', new Float32Array([...rotation, ...breath, ...rotation]));
  }
  const rest = [0, SIDE_HEIGHT, 0];
  hold(hips, 'translation', new Float32Array([...rest, ...rest, ...rest]));
  return { name: SLEEP_CLIP, channels, samplers };
}

function turnInBodySpace(
  local: quat[],
  parents: readonly number[],
  index: number,
  degrees: number,
  bodyAxis: vec3
): void {
  const parent = quat.create();
  for (let at = parents[index]!; at >= 0; at = parents[at]!) quat.multiply(parent, local[at]!, parent);
  const axis = vec3.transformQuat(vec3.create(), bodyAxis, quat.invert(quat.create(), parent) ?? parent);
  quat.multiply(local[index]!, quat.setAxisAngle(quat.create(), axis, degrees * DEGREE), local[index]!);
}

function parentIndices(nodes: readonly SkinnedGlbNode[]): number[] {
  const parents = nodes.map(() => -1);
  nodes.forEach((node, index) => {
    for (const child of node.children) parents[child] = index;
  });
  return parents;
}
