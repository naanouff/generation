import { solveTwoBoneIk, type TwoBoneIkResult } from '@naanouff/w3dts-animation';
import {
  HierarchyComponent,
  TransformComponent,
  type World,
} from '@naanouff/w3dts-core';
import { mat4, quat, vec3 } from 'gl-matrix';
import { TOOL_GRIPS, type ToolName } from './toolModels';

export type InhabitantTool = ToolName | null;

export type ArmIkMask = {
  left: boolean;
  right: boolean;
};

export class InhabitantIkComponent {
  public static readonly componentName = 'InhabitantIkComponent';

  public constructor(
    public leftArm: number,
    public leftForeArm: number,
    public leftHand: number,
    public rightArm: number,
    public rightForeArm: number,
    public rightHand: number,
    public tools: Record<ToolName, number>,
    public tool: InhabitantTool,
    /** Emprise de la seconde main sur le manche, de 0 à 1. */
    public gripWeight = 0
  ) {}
}

export function reachHandTarget(input: {
  root: readonly [number, number, number];
  mid: readonly [number, number, number];
  end: readonly [number, number, number];
  target: readonly [number, number, number];
}): TwoBoneIkResult {
  return solveTwoBoneIk(input.root, input.mid, input.end, input.target);
}

export function armIkForTool(tool: InhabitantTool): ArmIkMask {
  return { left: tool !== null && TOOL_GRIPS[tool].secondHand !== undefined, right: false };
}

export function applyInhabitantIk(world: World): void {
  const holders = world.query<[InhabitantIkComponent]>([InhabitantIkComponent]);
  for (const [body, [ik]] of holders.iter()) {
    const grip = ik.tool && ik.gripWeight > 0 ? TOOL_GRIPS[ik.tool].secondHand : undefined;
    if (grip) {
      // Le moteur replace toute la vallée juste après : ici, seul ce corps doit être à jour.
      refreshLimb(world, body);
      const free = worldPoint(world, ik.leftHand);
      const held = secondaryGrip(world, ik.rightHand, grip);
      const target = vec3.lerp(vec3.create(), free, held, ik.gripWeight) as [number, number, number];
      poseArm(world, ik.leftArm, ik.leftForeArm, ik.leftHand, target);
    }
  }
}

function poseArm(
  world: World,
  arm: number,
  foreArm: number,
  hand: number,
  target: [number, number, number]
): void {
  const root = worldPoint(world, arm);
  const mid = worldPoint(world, foreArm);
  const end = worldPoint(world, hand);
  const solved = reachHandTarget({ root, mid, end, target });
  rotateToward(world, arm, mid, solved.mid);
  refreshLimb(world, arm);
  rotateToward(world, foreArm, worldPoint(world, hand), solved.end);
  refreshLimb(world, foreArm);
}

/** Replace un os et ce qui en dépend, sans repasser sur le reste de la vallée. */
export function refreshLimb(world: World, bone: number): void {
  const transform = world.getComponent(bone, TransformComponent);
  if (!transform) return;
  const hierarchy = world.getComponent(bone, HierarchyComponent);
  const parent = hierarchy?.parent;
  const above = parent === undefined || parent === null ? undefined : world.getComponent(parent, TransformComponent);
  if (above) mat4.multiply(transform.worldTransform, above.worldTransform, transform.localTransform);
  else mat4.copy(transform.worldTransform, transform.localTransform);
  for (const child of hierarchy?.children ?? []) refreshLimb(world, child);
}

/** Tourne un os pour que son bout passe d’un point à un autre. Ce qui en dépend reste à replacer. */
export function rotateToward(
  world: World,
  bone: number,
  currentEnd: readonly [number, number, number],
  desiredEnd: readonly [number, number, number]
): void {
  const transform = world.getComponent(bone, TransformComponent);
  if (!transform) return;
  const origin = worldPoint(world, bone);
  const from = vec3.fromValues(
    currentEnd[0] - origin[0],
    currentEnd[1] - origin[1],
    currentEnd[2] - origin[2]
  );
  const to = vec3.fromValues(
    desiredEnd[0] - origin[0],
    desiredEnd[1] - origin[1],
    desiredEnd[2] - origin[2]
  );
  if (vec3.length(from) < 1e-5 || vec3.length(to) < 1e-5) return;
  vec3.normalize(from, from);
  vec3.normalize(to, to);
  const delta = quat.create();
  quat.rotationTo(delta, from, to);
  const worldRotation = quat.create();
  mat4.getRotation(worldRotation, transform.worldTransform);
  const nextWorld = quat.create();
  quat.multiply(nextWorld, delta, worldRotation);
  const parent = parentWorldRotation(world, bone);
  const inverseParent = quat.invert(quat.create(), parent) ?? quat.create();
  quat.multiply(transform.rotation, inverseParent, nextWorld);
  transform.updateLocalTransform();
}

function secondaryGrip(
  world: World,
  rightHand: number,
  grip: readonly [number, number, number]
): [number, number, number] {
  const hand = world.getComponent(rightHand, TransformComponent);
  const point = worldPoint(world, rightHand);
  if (!hand) return point;
  const offset = vec3.fromValues(grip[0], grip[1], grip[2]);
  vec3.transformQuat(offset, offset, worldRotationOf(hand));
  return [point[0] + offset[0], point[1] + offset[1], point[2] + offset[2]];
}

function worldPoint(world: World, entity: number): [number, number, number] {
  const transform = world.getComponent(entity, TransformComponent);
  if (!transform) return [0, 0, 0];
  return [transform.worldTransform[12]!, transform.worldTransform[13]!, transform.worldTransform[14]!];
}

function worldRotationOf(transform: TransformComponent): quat {
  const rotation = quat.create();
  mat4.getRotation(rotation, transform.worldTransform);
  return rotation;
}

function parentWorldRotation(world: World, entity: number): quat {
  const hierarchy = world.getComponent(entity, HierarchyComponent);
  const parent = hierarchy?.parent;
  if (parent === undefined || parent === null) return quat.create();
  const transform = world.getComponent(parent, TransformComponent);
  return transform ? worldRotationOf(transform) : quat.create();
}
