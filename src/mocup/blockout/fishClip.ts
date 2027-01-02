import { quat, vec3 } from 'gl-matrix';
import { FISH_CLIP } from '../../gameView/inhabitantClip';
import { reachHandTarget } from './inhabitantIk';
import type { SkinnedGlbClip, SkinnedGlbNode } from './skinnedGlb';
import { TOOL_GRIPS } from './toolModels';

/** Inclinaison de la canne au repos. Le fil du modèle tombe droit à cet angle : `ROD_LIFT` de `scripts/prepare-author-models.py`. */
export const ROD_LIFT_DEGREES = 32;
const STRIKE_DEGREES = 20;
/** La part du clip où la canne ferre. */
export const HOOK_SHARE = 0.62;
const FRAME_SECONDS = 0.1;
/** Le poignet, depuis l’épaule : en avant, plus bas, vers le milieu du corps. En longueurs de bras. */
const WRIST_REACH = vec3.fromValues(0.14, -0.6, 0.56);
const SIDEWAYS = vec3.fromValues(1, 0, 0);

/** Pêcher : l’attente filmée, où le bras droit tient la canne vers l’eau et ferre une fois par boucle. */
export function fishClip(idle: SkinnedGlbClip, nodes: readonly SkinnedGlbNode[]): SkinnedGlbClip {
  const [arm, foreArm, hand] = ['RightArm', 'RightForeArm', 'RightHand'].map((name) => {
    const index = nodes.findIndex((node) => node.name === name);
    if (index < 0) throw new Error(`Le squelette du personnage n’a pas d’os ${name}.`);
    return index;
  }) as [number, number, number];
  const posed = new Set([arm, foreArm, hand]);
  const kept = idle.channels.filter((channel) => !(channel.path === 'rotation' && posed.has(channel.targetNodeIndex)));
  const seconds = Math.max(...idle.samplers.map((sampler) => sampler.input[sampler.input.length - 1] ?? 0));
  const frames = Math.max(1, Math.round(seconds / FRAME_SECONDS));
  const input = Float32Array.from({ length: frames + 1 }, (_, frame) => (frame / frames) * seconds);
  const outputs = [arm, foreArm, hand].map(() => new Float32Array(input.length * 4));

  input.forEach((time, frame) => {
    const pose = armPose(idle, nodes, [arm, foreArm, hand], time, strikeAt(time / seconds));
    pose.forEach((rotation, bone) => outputs[bone]!.set(rotation, frame * 4));
  });

  return {
    name: FISH_CLIP,
    channels: [
      ...kept,
      ...[arm, foreArm, hand].map((targetNodeIndex, bone) => ({
        samplerIndex: idle.samplers.length + bone,
        targetNodeIndex,
        path: 'rotation' as const,
      })),
    ],
    samplers: [...idle.samplers, ...outputs.map((output) => ({ interpolation: 'LINEAR' as const, input, output }))],
  };
}

/** Part du geste de ferrage, de 0 à 1 : un coup sec, puis la canne redescend. */
function strikeAt(share: number): number {
  const since = share - HOOK_SHARE;
  if (since < 0 || since > 0.24) return 0;
  return since < 0.04 ? since / 0.04 : (1 + Math.cos(((since - 0.04) / 0.2) * Math.PI)) / 2;
}

type Bones = readonly [arm: number, foreArm: number, hand: number];

function armPose(
  clip: SkinnedGlbClip,
  nodes: readonly SkinnedGlbNode[],
  [arm, foreArm, hand]: Bones,
  time: number,
  strike: number
): [quat, quat, quat] {
  const shoulder = worldAt(clip, nodes, nodes.findIndex((node) => node.children.includes(arm)), time);
  const armLocal = rotationAt(clip, nodes, arm, time);
  const foreArmLocal = rotationAt(clip, nodes, foreArm, time);
  const root = placed(shoulder, nodes[arm]!.translation);
  const armWorld = quat.multiply(quat.create(), shoulder.rotation, armLocal);
  const mid = placed({ position: root, rotation: armWorld }, nodes[foreArm]!.translation);
  const foreArmWorld = quat.multiply(quat.create(), armWorld, foreArmLocal);
  const end = placed({ position: mid, rotation: foreArmWorld }, nodes[hand]!.translation);

  const reach = vec3.length(nodes[foreArm]!.translation) + vec3.length(nodes[hand]!.translation);
  const target = vec3.scaleAndAdd(vec3.create(), root, WRIST_REACH, reach);
  target[1]! += strike * 0.12 * reach;
  const solved = reachHandTarget({ root: triple(root), mid: triple(mid), end: triple(end), target: triple(target) });

  const armPosed = quat.multiply(quat.create(), turn(root, mid, solved.mid), armWorld);
  const midPosed = placed({ position: root, rotation: armPosed }, nodes[foreArm]!.translation);
  const foreArmCarried = quat.multiply(quat.create(), armPosed, foreArmLocal);
  const endCarried = placed({ position: midPosed, rotation: foreArmCarried }, nodes[hand]!.translation);
  const foreArmPosed = quat.multiply(quat.create(), turn(midPosed, endCarried, solved.end), foreArmCarried);
  const handPosed = rodInHand(ROD_LIFT_DEGREES + strike * STRIKE_DEGREES);
  return [
    localTo(shoulder.rotation, armPosed),
    localTo(armPosed, foreArmPosed),
    localTo(foreArmPosed, handPosed),
  ];
}

/** Rotation de la main dans le repère du corps, pour que la canne monte devant à l’angle voulu. */
function rodInHand(liftDegrees: number): quat {
  // La canne suit +Y et son fil part vers +Z : la coucher vers l’avant depuis la verticale.
  const rod = quat.setAxisAngle(quat.create(), SIDEWAYS, ((90 - liftDegrees) * Math.PI) / 180);
  return quat.multiply(quat.create(), rod, quat.conjugate(quat.create(), TOOL_GRIPS.rod.rotation));
}

type Placed = { position: vec3; rotation: quat };

function worldAt(clip: SkinnedGlbClip, nodes: readonly SkinnedGlbNode[], index: number, time: number): Placed {
  if (index < 0) return { position: vec3.create(), rotation: quat.create() };
  const parent = worldAt(clip, nodes, nodes.findIndex((node) => node.children.includes(index)), time);
  return {
    position: placed(parent, sampled(clip, index, 'translation', time) ?? nodes[index]!.translation),
    rotation: quat.multiply(quat.create(), parent.rotation, rotationAt(clip, nodes, index, time)),
  };
}

function rotationAt(clip: SkinnedGlbClip, nodes: readonly SkinnedGlbNode[], index: number, time: number): quat {
  const rotation = quat.clone((sampled(clip, index, 'rotation', time) ?? nodes[index]!.rotation) as unknown as quat);
  return quat.normalize(rotation, rotation);
}

function sampled(
  clip: SkinnedGlbClip,
  index: number,
  path: 'rotation' | 'translation',
  time: number
): ArrayLike<number> | null {
  const channel = clip.channels.find((entry) => entry.targetNodeIndex === index && entry.path === path);
  if (!channel) return null;
  const { input, output } = clip.samplers[channel.samplerIndex]!;
  const size = path === 'rotation' ? 4 : 3;
  const after = input.findIndex((key) => key >= time);
  const next = after < 0 ? input.length - 1 : after;
  const previous = Math.max(0, next - 1);
  const span = input[next]! - input[previous]!;
  const share = span > 0 ? Math.min(1, (time - input[previous]!) / span) : 0;
  const from = output.subarray(previous * size, previous * size + size);
  const to = output.subarray(next * size, next * size + size);
  if (path === 'rotation') return quat.slerp(quat.create(), from as unknown as quat, to as unknown as quat, share);
  return vec3.lerp(vec3.create(), from as unknown as vec3, to as unknown as vec3, share);
}

function placed(parent: Placed, offset: ArrayLike<number>): vec3 {
  const point = vec3.transformQuat(vec3.create(), offset as unknown as vec3, parent.rotation);
  return vec3.add(point, point, parent.position);
}

/** Plus courte rotation qui amène `from` vers `to`, vus de `origin`. */
function turn(origin: vec3, from: vec3, to: ArrayLike<number>): quat {
  const start = vec3.subtract(vec3.create(), from, origin);
  const goal = vec3.subtract(vec3.create(), to as unknown as vec3, origin);
  return quat.rotationTo(quat.create(), vec3.normalize(start, start), vec3.normalize(goal, goal));
}

function localTo(parent: quat, rotation: quat): quat {
  const local = quat.multiply(quat.create(), quat.conjugate(quat.create(), parent), rotation);
  return quat.normalize(local, local);
}

function triple(point: vec3): [number, number, number] {
  return [point[0]!, point[1]!, point[2]!];
}
