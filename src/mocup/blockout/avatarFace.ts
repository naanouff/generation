import { MorphWeightsComponent, TransformComponent, type World } from '@naanouff/w3dts-core';
import { quat } from 'gl-matrix';
import { EYE_BONES, eyeGaze, FACE_SHAPES, faceWeights, type FacePose, type Gaze } from '../../avatar/face';
import type { SkinnedGlbMesh, SkinnedGlbMorphs } from './skinnedGlb';

type Eye = { entity: number; rest: quat };

/** Un visage qui joue : le maillage qui porte les formes, et les deux yeux. */
export class AvatarFaceComponent {
  public static readonly componentName = 'AvatarFaceComponent';

  public constructor(
    public readonly mesh: number,
    public readonly eyes: readonly Eye[]
  ) {}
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
  world.addComponent(root, new AvatarFaceComponent(mesh, eyes));
}

/** Montre une expression et un regard. Un corps sans visage qui joue reste comme il est peint. */
export function showFace(world: World, root: number, pose: FacePose): void {
  showFaceShapes(world, root, faceWeights(pose), pose.gaze);
}

/** Les huit poids un par un : le studio essaie ainsi une forme seule. */
export function showFaceShapes(world: World, root: number, weights: readonly number[], gaze: Gaze): void {
  const face = world.getComponent(root, AvatarFaceComponent);
  if (!face) return;
  world.getComponent(face.mesh, MorphWeightsComponent)?.weights.set(weights);
  turnEyes(world, root, gaze);
}

export function turnEyes(world: World, root: number, gaze: Gaze): void {
  const face = world.getComponent(root, AvatarFaceComponent);
  if (!face) return;
  const { yaw, pitch } = eyeGaze(gaze);
  // Tourner autour de X fait descendre le regard : lever les yeux est un angle négatif.
  const turn = quat.fromEuler(quat.create(), (-pitch * 180) / Math.PI, (yaw * 180) / Math.PI, 0);
  for (const { entity, rest } of face.eyes) {
    const transform = world.getComponent(entity, TransformComponent);
    if (!transform) continue;
    quat.multiply(transform.rotation, rest, turn);
    transform.updateLocalTransform();
  }
}
