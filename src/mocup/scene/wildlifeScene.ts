import { TransformComponent, type ResourceManager, type Scene, type World } from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';
import { createValleyAnimals, type AnimalKind } from '../../game/model/animals';
import type { AnimalView } from '../../gameView/colonyView';
import {
  ANIMAL_BODIES,
  animalBodyState,
  animalClipPose,
  animalStrides,
  bodyHeight,
  startMotion,
  stepMotion,
  swimmerRipple,
  type AnimalBodyState,
  type AnimalMotion,
} from '../blockout/animalMotion';
import { animalLook, loadAnimalModel, type AnimalLook } from '../blockout/animalModels';
import { setValleyWaterFloaters, WATER_LILY_SLOTS, type WaterFloater } from '../blockout/materials';
import { applyMeshVisibility } from '../blockout/meshVisibility';
import { PoseMixer } from '../blockout/poseMixer';
import { WATER_SURFACE_LIFT, walkHeight } from '../blockout/riverIce';
import { spawnSkinnedModel, type SkinnedBody, type SkinnedModel } from '../blockout/skinnedModel';
import { sampleRiverHit, sampleRiverWaterHeight } from '../blockout/valleyElevation';
import type { ValleyHeightfield } from '../blockout/valleyHeight';
import { RIVER } from '../layout';

const MAX_FRAME_SECONDS = 0.1;

type Animal = {
  kind: AnimalKind;
  /** Petits et grands : chaque bête a sa taille, à 8 % près. */
  size: number;
  body: SkinnedBody;
  mixer: PoseMixer;
  motion: AnimalMotion | null;
};

/** `bodies` : les bêtes visibles à cette image. */
export type WildlifeHandle = { animals: Map<string, Animal>; bodies: AnimalBodyState[]; lastMs: number };

export function animalRoots(handle: WildlifeHandle): Map<string, number> {
  return new Map([...handle.animals].map(([id, { body }]) => [id, body.root.entityId]));
}

export async function spawnWildlife(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice
): Promise<WildlifeHandle> {
  const models = new Map<AnimalLook, SkinnedModel>();
  const ranks = new Map<AnimalKind, number>();
  const animals = new Map<string, Animal>();
  for (const [index, { id, kind }] of createValleyAnimals().entries()) {
    const rank = ranks.get(kind) ?? 0;
    ranks.set(kind, rank + 1);
    const look = animalLook(kind, rank);
    const model = models.get(look) ?? (await loadAnimalModel(resourceManager, device, look));
    models.set(look, model);
    const body = spawnSkinnedModel({ scene, world, resourceManager, device }, id, model, model.parsed.clips);
    const mixer = new PoseMixer(body.player.clips, animalStrides);
    body.player.source = mixer;
    applyMeshVisibility(world, body.meshNode, false);
    animals.set(id, { kind, size: 0.92 + 0.16 * ((index * 0.618) % 1), body, mixer, motion: null });
  }
  return { animals, bodies: [], lastMs: 0 };
}

/** `pace` vaut 0 en pause : les bêtes se figent avec le jeu. */
export function syncWildlife(
  handle: WildlifeHandle,
  world: World,
  field: ValleyHeightfield,
  views: readonly AnimalView[],
  { pace, riverFrozen }: { pace: number; riverFrozen: boolean },
  resourceManager: ResourceManager,
  nowMs: number
): void {
  const seconds = Math.min(MAX_FRAME_SECONDS, Math.max(0, (nowMs - handle.lastMs) / 1000)) * pace;
  handle.lastMs = nowMs;
  const ripples: WaterFloater[] = [];
  const bodies: AnimalBodyState[] = [];
  const shown = new Map(views.map((view) => [view.id, view]));
  for (const [id, animal] of handle.animals) {
    const view = shown.get(id);
    if (!view) {
      if (animal.motion) applyMeshVisibility(world, animal.body.meshNode, false);
      animal.motion = null;
      if (swims(animal.kind)) ripples.push([0, 0, 0, 0]);
      continue;
    }
    if (!animal.motion) applyMeshVisibility(world, animal.body.meshNode, true);
    animal.motion = animal.motion ? stepMotion(animal.motion, animal.kind, view, seconds) : startMotion(view);
    const stand = poseAnimal(world, field, animal, animal.motion, pace, riverFrozen);
    bodies.push(animalBodyState(id, animal.kind, animal.size, animal.motion, view.goal, stand));
    if (swims(animal.kind)) ripples.push(swimmerRipple(animal.motion, animal.kind, animal.size, stand.afloat));
  }
  handle.bodies = bodies;
  setValleyWaterFloaters(resourceManager, WATER_LILY_SLOTS, ripples);
}

function poseAnimal(
  world: World,
  field: ValleyHeightfield,
  { kind, size, body, mixer }: Animal,
  motion: AnimalMotion,
  pace: number,
  riverFrozen: boolean
): { y: number; afloat: boolean } {
  const { x, z, yaw, roll } = motion;
  const { scale, halfLength } = ANIMAL_BODIES[kind];
  const groundY = walkHeight(field, x, z, riverFrozen);
  const open = !riverFrozen && sampleRiverHit(x, z).dist < RIVER.bankHalfWidth;
  const waterY = open ? sampleRiverWaterHeight(x, z) + WATER_SURFACE_LIFT : null;
  const { y, afloat } = bodyHeight(
    motion,
    kind,
    size,
    groundY,
    waterY
  );
  const stand = { y: afloat && waterY !== null ? waterY : groundY, afloat };
  mixer.setPose(animalClipPose(motion, kind, afloat, pace));

  const transform = world.getComponent(body.root.entityId, TransformComponent);
  if (!transform) return stand;
  const reach = halfLength * scale * size;
  const ahead = walkHeight(field, x + Math.sin(yaw) * reach, z + Math.cos(yaw) * reach, riverFrozen);
  const behind = walkHeight(field, x - Math.sin(yaw) * reach, z - Math.cos(yaw) * reach, riverFrozen);
  quat.setAxisAngle(transform.rotation, [0, 1, 0], yaw);
  if (!afloat) quat.rotateX(transform.rotation, transform.rotation, -Math.atan2(ahead - behind, reach * 2));
  quat.rotateZ(transform.rotation, transform.rotation, roll);
  vec3.set(transform.position, x, y, z);
  vec3.set(transform.scale, scale * size, scale * size, scale * size);
  transform.updateLocalTransform();
  return stand;
}

function swims(kind: AnimalKind): boolean {
  return ANIMAL_BODIES[kind].waterline !== undefined;
}
