import { solveTwoBoneIk } from '@naanouff/w3dts-animation';
import { TransformComponent, type World } from '@naanouff/w3dts-core';
import { mat3, mat4, quat, vec3 } from 'gl-matrix';
import { refreshLimb, rotateToward } from '../../mocup/blockout/inhabitantIk';
import { rotateTo } from './gaze';

export type Point = [number, number, number];
/** L’attache, le coude ou le genou, puis le bout. */
export type Joints = readonly [Point, Point, Point];

/** Membre presque tendu, jamais tout à fait : un coude droit ne sait plus de quel côté plier. */
export const STRETCH = 0.995;
/** Sous cette part, un membre est trop droit pour montrer de quel côté il plie. */
const STRAIGHT = 0.05;

/** Le milieu et le bout qui mènent à la cible, à une distance que le membre peut faire. `fold` : l’angle le plus fermé, en radians. */
export function reach(
  [root, mid, end]: Joints,
  at: readonly [number, number, number],
  { pole, fold, longest = 0 }: { pole: (toward: vec3) => vec3; fold: number; longest?: number }
): { mid: Point; end: Point } {
  const [upper, lower] = [vec3.distance(root, mid), vec3.distance(mid, end)];
  const toward = vec3.subtract(vec3.create(), at as vec3, root);
  const nearest = Math.sqrt(upper ** 2 + lower ** 2 - 2 * upper * lower * Math.cos(fold));
  const distance = Math.min(Math.max((upper + lower) * STRETCH, longest), Math.max(nearest, vec3.length(toward)));
  if (vec3.length(toward) < 1e-4) vec3.subtract(toward, end, root);
  vec3.normalize(toward, toward);
  const way = pole(toward);
  const along = (length: number, direction: vec3): Point => [...vec3.scaleAndAdd(vec3.create(), root, direction, length)] as Point;
  // Le calcul lit la longueur des os et le côté du pli dans la pose qu’on lui donne : un membre tendu vers ce côté dit les deux.
  return solveTwoBoneIk(root, along(upper, way), along(upper + lower, way), along(distance, toward));
}

/** Tourne le premier os vers son nouveau pli, et garde la peau du côté où il plie. */
export function swing(world: World, bone: number, before: Joints, after: Joints): void {
  const [old, next] = [foldOf(before), foldOf(after)];
  if (!old || !next) rotateToward(world, bone, before[1], after[1]);
  else rotateTo(world, bone, quat.multiply(quat.create(), quat.multiply(quat.create(), next, quat.conjugate(quat.create(), old)), rotationOf(world, bone)));
  refreshLimb(world, bone);
}

/** L’orientation d’un membre : son os, et la charnière du pli. Rien s’il est trop droit. */
function foldOf([root, mid, end]: Joints): quat | null {
  const bone = vec3.normalize(vec3.create(), vec3.subtract(vec3.create(), mid, root));
  const next = vec3.normalize(vec3.create(), vec3.subtract(vec3.create(), end, mid));
  const hinge = vec3.cross(vec3.create(), bone, next);
  if (vec3.length(hinge) < STRAIGHT) return null;
  vec3.normalize(hinge, hinge);
  const third = vec3.cross(vec3.create(), hinge, bone);
  const turn = quat.fromMat3(quat.create(), mat3.fromValues(...(hinge as Point), ...(bone as Point), ...(third as Point)));
  return quat.normalize(turn, turn);
}

export function pointOf(world: World, entity: number): Point {
  return [...mat4.getTranslation(vec3.create(), world.getComponent(entity, TransformComponent)!.worldTransform)] as Point;
}

export function rotationOf(world: World, entity: number): quat {
  const rotation = mat4.getRotation(quat.create(), world.getComponent(entity, TransformComponent)!.worldTransform);
  return quat.normalize(rotation, rotation);
}
