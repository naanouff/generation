import {
  HierarchyComponent,
  Mesh,
  SceneNode,
  TransformComponent,
  type Material,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';

export type SpawnPose = {
  x: number;
  y: number;
  z: number;
  yaw?: number;
  pitch?: number;
  scale?: readonly [number, number, number];
};

export function spawnMesh(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  name: string,
  mesh: Mesh,
  material: Material,
  pose: SpawnPose
): SceneNode {
  resourceManager.uploadMesh(mesh);
  const node = new SceneNode(name, world, mesh, material);
  scene.add(node);
  applyPose(world, node, pose);
  return node;
}

export function attachEntityToScene(scene: Scene, world: World, entity: number): void {
  world.addComponent(entity, new HierarchyComponent(scene.entityId));
  const parent = world.getComponent(scene.entityId, HierarchyComponent);
  if (parent && !parent.children.includes(entity)) {
    parent.children.push(entity);
  }
}

export function applyPose(world: World, node: SceneNode, pose: SpawnPose): void {
  const transform = world.getComponent(node.entityId, TransformComponent);
  if (!transform) return;
  vec3.set(transform.position, pose.x, pose.y, pose.z);
  quat.fromEuler(
    transform.rotation,
    ((pose.pitch ?? 0) * 180) / Math.PI,
    ((pose.yaw ?? 0) * 180) / Math.PI,
    0
  );
  if (pose.scale) {
    vec3.set(transform.scale, pose.scale[0], pose.scale[1], pose.scale[2]);
  }
  transform.updateLocalTransform();
}
