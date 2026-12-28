import { SceneNode, TransformComponent, type ResourceManager, type Scene, type World } from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';
import { createValleyAnimals, type AnimalKind } from '../../game/model/animals';
import type { AnimalView } from '../../gameView/colonyView';
import {
  bodyLift,
  legSwing,
  startMotion,
  stepMotion,
  type AnimalMotion,
} from '../blockout/animalMotion';
import { loadAnimalModel, type AnimalModel } from '../blockout/animalModels';
import { spawnMesh } from '../blockout/spawn';
import { sampleValleyHeight, type ValleyHeightfield } from '../blockout/valleyHeight';

const MAX_FRAME_SECONDS = 0.1;

type AnimalNode = {
  kind: AnimalKind;
  root: SceneNode;
  head: SceneNode | null;
  legs: Array<{ name: string; node: SceneNode }>;
  motion: AnimalMotion | null;
};

export type WildlifeHandle = { animals: Map<string, AnimalNode>; lastMs: number };

export async function spawnWildlife(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice
): Promise<WildlifeHandle> {
  const models = new Map<AnimalKind, AnimalModel>();
  const animals = new Map<string, AnimalNode>();
  for (const { id, kind } of createValleyAnimals()) {
    const model = models.get(kind) ?? (await loadAnimalModel(resourceManager, device, kind));
    models.set(kind, model);
    animals.set(id, spawnAnimal(scene, world, resourceManager, id, kind, model));
  }
  return { animals, lastMs: 0 };
}

/** `pace` vaut 0 en pause : les bêtes se figent avec le jeu. */
export function syncWildlife(
  handle: WildlifeHandle,
  world: World,
  field: ValleyHeightfield,
  views: readonly AnimalView[],
  hour: number,
  pace: number,
  nowMs: number
): void {
  const seconds = Math.min(MAX_FRAME_SECONDS, Math.max(0, (nowMs - handle.lastMs) / 1000)) * pace;
  handle.lastMs = nowMs;
  const shown = new Map(views.map((view) => [view.id, view]));
  for (const [id, animal] of handle.animals) {
    const view = shown.get(id);
    if (!view) {
      if (animal.motion) setPose(world, animal.root, { scale: 0 });
      animal.motion = null;
      continue;
    }
    animal.motion = animal.motion
      ? stepMotion(animal.motion, animal.kind, view, hour, seconds)
      : startMotion(view);
    poseAnimal(world, field, animal, animal.motion);
  }
}

function poseAnimal(world: World, field: ValleyHeightfield, animal: AnimalNode, motion: AnimalMotion): void {
  const rotation = quat.setAxisAngle(quat.create(), [0, 1, 0], motion.yaw);
  quat.rotateZ(rotation, rotation, motion.roll);
  setPose(world, animal.root, {
    position: [
      motion.x,
      sampleValleyHeight(field, motion.x, motion.z) + bodyLift(motion, animal.kind),
      motion.z,
    ],
    rotation,
    scale: 1,
  });
  if (animal.head) setPose(world, animal.head, { rotation: pitch(motion.headPitch) });
  for (const { name, node } of animal.legs) {
    setPose(world, node, { rotation: pitch(legSwing(motion, animal.kind, name)) });
  }
}

function spawnAnimal(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  id: string,
  kind: AnimalKind,
  model: AnimalModel
): AnimalNode {
  const root = new SceneNode(id, world);
  scene.add(root);
  const parts = model.parts.map(({ name, pivot, mesh }) => {
    const [x, y, z] = pivot;
    const node = spawnMesh(scene, world, resourceManager, `${id}:${name}`, mesh, model.material, { x, y, z });
    root.add(node);
    return { name, node };
  });
  setPose(world, root, { scale: 0 });
  return {
    kind,
    root,
    head: parts.find((part) => part.name === 'head')?.node ?? null,
    legs: parts.filter((part) => /^(front|hind)[LR]$/.test(part.name)),
    motion: null,
  };
}

function pitch(angle: number): quat {
  return quat.setAxisAngle(quat.create(), [1, 0, 0], angle);
}

function setPose(
  world: World,
  node: SceneNode,
  pose: { position?: readonly [number, number, number]; rotation?: quat; scale?: number }
): void {
  const transform = world.getComponent(node.entityId, TransformComponent);
  if (!transform) return;
  if (pose.position) vec3.set(transform.position, ...pose.position);
  if (pose.rotation) quat.copy(transform.rotation, pose.rotation);
  if (pose.scale !== undefined) vec3.set(transform.scale, pose.scale, pose.scale, pose.scale);
  transform.updateLocalTransform();
}
