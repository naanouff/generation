import { MorphWeightsComponent, TransformComponent, type World } from '@naanouff/w3dts-core';
import { quat } from 'gl-matrix';
import { EYE_BONES, eyeGaze, FACE_CONTROLS, FACE_SHAPES, faceWeights, type FacePose, type Gaze, MOUTH_BONES } from '../../avatar/face';
import type { SkinnedGlbMesh, SkinnedGlbMorphs } from './skinnedGlb';

type Eye = { entity: number; rest: quat };
type MouthBone = Eye & { control: number; turn: number };

/** Un visage qui joue : le maillage qui porte les formes, les deux yeux, et les os de la bouche. */
export class AvatarFaceComponent {
  public static readonly componentName = 'AvatarFaceComponent';

  public constructor(
    public readonly mesh: number,
    public readonly eyes: readonly Eye[],
    /** Vide sur un visage d’essai, dont la bouche est peinte. */
    public readonly mouth: readonly MouthBone[] = []
  ) {}

  /** Ce qui bouge avec la peau du visage : la barbe. */
  public readonly followers: number[] = [];
}

/** Range les formes du modèle dans l’ordre du contrat. Une forme absente ne bouge rien. */
export function packFaceShapes(morphs: SkinnedGlbMorphs, vertexCount: number): Float32Array {
  const stride = FACE_SHAPES.length;
  const packed = new Float32Array(vertexCount * stride * 4);
  FACE_SHAPES.forEach((shape, slot) => {
    const deltas = morphs.get(shape);
    if (!deltas) return;
    for (let vertex = 0; vertex < vertexCount; vertex += 1) {
      packed.set(deltas.subarray(vertex * 3, vertex * 3 + 3), (vertex * stride + slot) * 4);
    }
  });
  return packed;
}

/** Donne son visage au corps, si son modèle en a un. `nodes` suit l’ordre des nœuds du GLB. */
export function attachFace(
  world: World,
  root: number,
  mesh: number,
  parsed: Pick<SkinnedGlbMesh, 'morphs' | 'nodes'>,
  nodes: readonly { entityId: number }[]
): void {
  if (parsed.morphs.size === 0) return;
  const eyes = EYE_BONES.map((bone) => {
    const index = parsed.nodes.findIndex((node) => node.name === bone);
    if (index < 0) throw new Error(`Le visage n’a pas d’os ${bone}.`);
    return { entity: nodes[index]!.entityId, rest: quat.clone(parsed.nodes[index]!.rotation) };
  });
  const mouth = MOUTH_BONES.flatMap(({ bone, control, turn }): MouthBone[] => {
    const index = parsed.nodes.findIndex((node) => node.name === bone);
    if (index < 0) return [];
    return [{ entity: nodes[index]!.entityId, rest: quat.clone(parsed.nodes[index]!.rotation), control: FACE_CONTROLS.indexOf(control), turn }];
  });
  world.addComponent(root, new AvatarFaceComponent(mesh, eyes, mouth));
}

/** Montre une expression et un regard. Un corps sans visage qui joue reste comme il est peint. */
export function showFace(world: World, root: number, pose: FacePose): void {
  showFaceShapes(world, root, faceWeights(pose), pose.gaze);
}

/** Les réglages un par un, dans l’ordre de `FACE_CONTROLS` : le studio essaie ainsi une forme seule. */
export function showFaceShapes(world: World, root: number, weights: readonly number[], gaze: Gaze): void {
  const face = world.getComponent(root, AvatarFaceComponent);
  if (!face) return;
  for (const mesh of [face.mesh, ...face.followers]) {
    world.getComponent(mesh, MorphWeightsComponent)?.weights.set(weights.slice(0, FACE_SHAPES.length));
  }
  for (const { entity, rest, control, turn } of face.mouth) {
    turnBone(world, entity, rest, quat.setAxisAngle(quat.create(), [1, 0, 0], turn * weights[control]!));
  }
  turnEyes(world, root, gaze);
}

export function turnEyes(world: World, root: number, gaze: Gaze): void {
  const face = world.getComponent(root, AvatarFaceComponent);
  if (!face) return;
  const { yaw, pitch } = eyeGaze(gaze);
  // Tourner autour de X fait descendre le regard : lever les yeux est un angle négatif.
  const turn = quat.fromEuler(quat.create(), (-pitch * 180) / Math.PI, (yaw * 180) / Math.PI, 0);
  for (const { entity, rest } of face.eyes) turnBone(world, entity, rest, turn);
}

function turnBone(world: World, entity: number, rest: quat, turn: quat): void {
  const transform = world.getComponent(entity, TransformComponent);
  if (!transform) return;
  quat.multiply(transform.rotation, rest, turn);
  transform.updateLocalTransform();
}
