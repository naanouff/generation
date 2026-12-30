import {
  HierarchyComponent,
  Scene,
  SceneNode,
  TransformComponent,
  World,
  createTransformSystem,
} from '@naanouff/w3dts-core';
import { quat } from 'gl-matrix';
import { describe, expect, it } from 'vitest';
import {
  InhabitantIkComponent,
  applyInhabitantIk,
  armIkForTool,
  reachHandTarget,
} from '../src/mocup/blockout/inhabitantIk';
import { TOOL_GRIPS } from '../src/mocup/blockout/toolModels';

const toolEntities = (axe: number, other: number) => ({
  axe,
  pick: other,
  mallet: other,
  basket: other,
  jar: other,
  bow: other,
  rod: other,
  polishedAxe: other,
  scraper: other,
  needle: other,
});

describe('inhabitant hand IK', () => {
  it('reaches a hand target within the arm length', () => {
    const result = reachHandTarget({
      root: [0, 0, 0],
      mid: [0, 0.3, 0],
      end: [0, 0.6, 0],
      target: [0.12, 0.42, 0],
    });

    expect(result.reached).toBe(true);
    expect(distance(result.end, [0.12, 0.42, 0])).toBeLessThan(1e-4);
  });

  it('stops at full extension when the target is too far', () => {
    const result = reachHandTarget({
      root: [0, 0, 0],
      mid: [0, 0.3, 0],
      end: [0, 0.6, 0],
      target: [0, 2, 0],
    });

    expect(result.reached).toBe(false);
    expect(distance([0, 0, 0], result.end)).toBeCloseTo(0.6, 4);
    expect(distance(result.mid, result.end)).toBeCloseTo(0.3, 4);
  });

  it('leaves both arms on the clip when the basket is already parented to the right hand', () => {
    expect(armIkForTool('basket')).toEqual({ left: false, right: false });
    for (const tool of ['axe', 'pick', 'mallet'] as const) {
      expect(armIkForTool(tool)).toEqual({ left: true, right: false });
    }
    expect(armIkForTool(null)).toEqual({ left: false, right: false });
  });

  it('does not twist the right arm toward a basket already held in that hand', () => {
    const world = new World();
    const scene = new Scene(world);
    const root = bone(scene, world, 'root', [0, 0, 0]);
    const arm = bone(scene, world, 'RightArm', [0.2, 1.3, 0], root);
    const foreArm = bone(scene, world, 'RightForeArm', [0.25, 0, 0], arm);
    const hand = bone(scene, world, 'RightHand', [0.25, 0, 0], foreArm);
    const basket = bone(scene, world, 'basket', [0.03, -0.04, 0.02], hand);
    const leftArm = bone(scene, world, 'LeftArm', [-0.2, 1.3, 0], root);
    const leftForeArm = bone(scene, world, 'LeftForeArm', [-0.25, 0, 0], leftArm);
    const leftHand = bone(scene, world, 'LeftHand', [-0.25, 0, 0], leftForeArm);
    const axe = bone(scene, world, 'axe', [0, 0, 0], hand);
    world.addComponent(
      root.entityId,
      new InhabitantIkComponent(
        leftArm.entityId,
        leftForeArm.entityId,
        leftHand.entityId,
        arm.entityId,
        foreArm.entityId,
        hand.entityId,
        toolEntities(axe.entityId, basket.entityId),
        'basket'
      )
    );
    createTransformSystem()(world);
    const before = quat.clone(world.getComponent(arm.entityId, TransformComponent)!.rotation);

    applyInhabitantIk(world);

    const after = world.getComponent(arm.entityId, TransformComponent)!.rotation;
    expect(after[0]).toBeCloseTo(before[0]!, 5);
    expect(after[1]).toBeCloseTo(before[1]!, 5);
    expect(after[2]).toBeCloseTo(before[2]!, 5);
    expect(after[3]).toBeCloseTo(before[3]!, 5);
  });

  it('leaves the left arm on the clip while a woodcutter holds the axe outside work', () => {
    const world = new World();
    const scene = new Scene(world);
    const root = bone(scene, world, 'root', [0, 0, 0]);
    const leftArm = bone(scene, world, 'LeftArm', [-0.2, 1.3, 0], root);
    const leftForeArm = bone(scene, world, 'LeftForeArm', [-0.25, 0, 0], leftArm);
    const leftHand = bone(scene, world, 'LeftHand', [-0.25, 0, 0], leftForeArm);
    const rightArm = bone(scene, world, 'RightArm', [0.2, 1.3, 0], root);
    const rightForeArm = bone(scene, world, 'RightForeArm', [0.25, 0, 0], rightArm);
    const rightHand = bone(scene, world, 'RightHand', [0.25, 0, 0], rightForeArm);
    const axe = bone(scene, world, 'axe', [0, 0, 0], rightHand);
    const basket = bone(scene, world, 'basket', [0, 0, 0], rightHand);
    const ik = new InhabitantIkComponent(
      leftArm.entityId,
      leftForeArm.entityId,
      leftHand.entityId,
      rightArm.entityId,
      rightForeArm.entityId,
      rightHand.entityId,
      toolEntities(axe.entityId, basket.entityId),
      'axe'
    );
    world.addComponent(root.entityId, ik);
    createTransformSystem()(world);
    const before = quat.clone(world.getComponent(leftArm.entityId, TransformComponent)!.rotation);

    applyInhabitantIk(world);

    const after = world.getComponent(leftArm.entityId, TransformComponent)!.rotation;
    expect(ik.gripWeight).toBe(0);
    expect(after[0]).toBeCloseTo(before[0]!, 5);
    expect(after[1]).toBeCloseTo(before[1]!, 5);
    expect(after[2]).toBeCloseTo(before[2]!, 5);
    expect(after[3]).toBeCloseTo(before[3]!, 5);
  });

  it('poses the left arm toward the axe grip only while the woodcutter is working', () => {
    const world = new World();
    const scene = new Scene(world);
    const root = bone(scene, world, 'root', [0, 0, 0]);
    const leftArm = bone(scene, world, 'LeftArm', [-0.2, 1.3, 0], root);
    const leftForeArm = bone(scene, world, 'LeftForeArm', [0, -0.25, 0], leftArm);
    const leftHand = bone(scene, world, 'LeftHand', [0, -0.25, 0], leftForeArm);
    const rightArm = bone(scene, world, 'RightArm', [0.2, 1.3, 0], root);
    const rightForeArm = bone(scene, world, 'RightForeArm', [0, -0.25, 0], rightArm);
    const rightHand = bone(scene, world, 'RightHand', [0, -0.25, 0], rightForeArm);
    const axe = bone(scene, world, 'axe', [0, 0, 0], rightHand);
    const basket = bone(scene, world, 'basket', [0, 0, 0], rightHand);
    const ik = new InhabitantIkComponent(
      leftArm.entityId,
      leftForeArm.entityId,
      leftHand.entityId,
      rightArm.entityId,
      rightForeArm.entityId,
      rightHand.entityId,
      toolEntities(axe.entityId, basket.entityId),
      'axe'
    );
    ik.gripWeight = 1;
    world.addComponent(root.entityId, ik);
    createTransformSystem()(world);
    const before = quat.clone(world.getComponent(leftArm.entityId, TransformComponent)!.rotation);

    applyInhabitantIk(world);

    const after = world.getComponent(leftArm.entityId, TransformComponent)!.rotation;
    const changed =
      Math.abs(after[0]! - before[0]!) +
      Math.abs(after[1]! - before[1]!) +
      Math.abs(after[2]! - before[2]!) +
      Math.abs(after[3]! - before[3]!);
    expect(changed).toBeGreaterThan(1e-4);
  });

  it('brings the working woodcutter left hand to the axe secondary grip', () => {
    const world = new World();
    const scene = new Scene(world);
    const root = bone(scene, world, 'root', [0, 0, 0]);
    const leftArm = bone(scene, world, 'LeftArm', [-0.15, 1.3, 0], root);
    const leftForeArm = bone(scene, world, 'LeftForeArm', [0, -0.25, 0], leftArm);
    const leftHand = bone(scene, world, 'LeftHand', [0, -0.25, 0], leftForeArm);
    const rightArm = bone(scene, world, 'RightArm', [0.15, 1.3, 0], root);
    const rightForeArm = bone(scene, world, 'RightForeArm', [0, -0.25, 0], rightArm);
    const rightHand = bone(scene, world, 'RightHand', [0, -0.25, 0], rightForeArm);
    const axe = bone(scene, world, 'axe', [0, 0, 0], rightHand);
    const basket = bone(scene, world, 'basket', [0, 0, 0], rightHand);
    const ik = new InhabitantIkComponent(
      leftArm.entityId,
      leftForeArm.entityId,
      leftHand.entityId,
      rightArm.entityId,
      rightForeArm.entityId,
      rightHand.entityId,
      toolEntities(axe.entityId, basket.entityId),
      'axe'
    );
    ik.gripWeight = 1;
    world.addComponent(root.entityId, ik);
    const refresh = createTransformSystem();
    refresh(world);
    const right = world.getComponent(rightHand.entityId, TransformComponent)!;
    const grip: [number, number, number] = [
      right.worldTransform[12]! + TOOL_GRIPS.axe.secondHand![0],
      right.worldTransform[13]! + TOOL_GRIPS.axe.secondHand![1],
      right.worldTransform[14]! + TOOL_GRIPS.axe.secondHand![2],
    ];

    applyInhabitantIk(world);
    refresh(world);

    const left = world.getComponent(leftHand.entityId, TransformComponent)!;
    const reached = Math.hypot(
      left.worldTransform[12]! - grip[0],
      left.worldTransform[13]! - grip[1],
      left.worldTransform[14]! - grip[2]
    );
    expect(reached).toBeLessThan(0.02);
  });
});

function bone(
  scene: Scene,
  world: World,
  name: string,
  position: readonly [number, number, number],
  parent?: SceneNode
): SceneNode {
  const node = new SceneNode(name, world);
  scene.add(node);
  if (parent) parent.add(node);
  const transform = world.getComponent(node.entityId, TransformComponent);
  if (transform) {
    transform.position[0] = position[0];
    transform.position[1] = position[1];
    transform.position[2] = position[2];
    transform.updateLocalTransform();
  }
  world.getComponent(node.entityId, HierarchyComponent);
  return node;
}

function distance(
  from: readonly [number, number, number],
  to: readonly [number, number, number]
): number {
  return Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
}
