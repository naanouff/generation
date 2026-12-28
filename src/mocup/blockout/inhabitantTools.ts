import {
  PrimitiveFactory,
  SceneNode,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { quat } from 'gl-matrix';
import { createBowMesh } from './bowMesh';
import { applyMeshVisibility } from './meshVisibility';
import { matteMaterial } from './materials';
import { applyPose } from './spawn';
import type { InhabitantIkComponent, InhabitantTool } from './inhabitantIk';

export type { InhabitantTool };

/** Inverse de la main gauche au moment de viser dans `Archery_Shot` : l’arc y est vertical. */
const BOW_GRIP = quat.fromValues(0.14, 0.28, 0.7, 0.65);

export function toolFor(input: {
  job: string | null;
  body: string;
  activity: string;
  visible: boolean;
}): InhabitantTool {
  if (!input.visible) return null;
  if (input.body === 'corps-h-enfant' || input.body === 'corps-f-enfant') return null;
  if (input.activity === 'sleep' || input.activity === 'hidden' || input.activity === 'idle') {
    return null;
  }
  if (input.job === 'wood') return 'axe';
  if (input.job === 'hunting') return 'bow';
  if (input.job === 'gathering' || input.job === 'water') return 'basket';
  return null;
}

export function spawnInhabitantTools(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  name: string,
  { leftHand, rightHand }: { leftHand: SceneNode; rightHand: SceneNode }
): { axe: number; basket: number; bow: number } {
  const handle = spawnMeshNode(
    scene,
    world,
    resourceManager,
    `${name}-axe-handle`,
    PrimitiveFactory.createCylinder(0.018, 0.018, 0.42, 8, 1),
    [0.42, 0.28, 0.16]
  );
  const head = spawnMeshNode(
    scene,
    world,
    resourceManager,
    `${name}-axe-head`,
    PrimitiveFactory.createCube(0.08),
    [0.45, 0.45, 0.48]
  );
  applyPose(world, head, { x: 0, y: 0.18, z: 0, scale: [1.4, 0.35, 0.7] });
  handle.add(head);

  const axe = new SceneNode(`${name}-axe`, world);
  scene.add(axe);
  axe.add(handle);
  rightHand.add(axe);
  applyPose(world, axe, { x: 0.02, y: 0.04, z: 0.01, yaw: 0.2 });
  applyMeshVisibility(world, axe, false);
  applyMeshVisibility(world, handle, false);
  applyMeshVisibility(world, head, false);

  const basket = spawnMeshNode(
    scene,
    world,
    resourceManager,
    `${name}-basket`,
    PrimitiveFactory.createCylinder(0.09, 0.07, 0.1, 10, 1),
    [0.62, 0.48, 0.28]
  );
  rightHand.add(basket);
  applyPose(world, basket, { x: 0.03, y: -0.04, z: 0.02 });
  applyMeshVisibility(world, basket, false);

  const bow = spawnMeshNode(scene, world, resourceManager, `${name}-bow`, createBowMesh(), [0.4, 0.26, 0.14]);
  leftHand.add(bow);
  applyPose(world, bow, { x: 0, y: 0.07, z: 0 });
  const grip = world.getComponent(bow.entityId, TransformComponent);
  if (grip) {
    quat.normalize(grip.rotation, BOW_GRIP);
    grip.updateLocalTransform();
  }
  applyMeshVisibility(world, bow, false);

  return { axe: axe.entityId, basket: basket.entityId, bow: bow.entityId };
}

export function showInhabitantTool(
  world: World,
  ik: InhabitantIkComponent,
  tool: InhabitantTool
): void {
  ik.tool = tool;
  setTreeVisible(world, ik.axe, tool === 'axe');
  setTreeVisible(world, ik.basket, tool === 'basket');
  setTreeVisible(world, ik.bow, tool === 'bow');
}

function spawnMeshNode(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  name: string,
  mesh: ReturnType<typeof PrimitiveFactory.createCube>,
  color: readonly [number, number, number]
): SceneNode {
  resourceManager.uploadMesh(mesh);
  const node = new SceneNode(name, world, mesh, matteMaterial(resourceManager, name, color));
  scene.add(node);
  return node;
}

function setTreeVisible(world: World, entity: number, visible: boolean): void {
  const node = new SceneNode(undefined, world, undefined, undefined, undefined, entity);
  applyMeshVisibility(world, node, visible);
  const transform = world.getComponent(entity, TransformComponent);
  if (!transform) return;
  const scale = visible ? 1 : 0;
  transform.scale[0] = scale;
  transform.scale[1] = scale;
  transform.scale[2] = scale;
  transform.updateLocalTransform();
}
