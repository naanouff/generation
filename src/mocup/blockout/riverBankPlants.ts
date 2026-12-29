import {
  InstancedMeshComponent,
  SceneNode,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { vec3 } from 'gl-matrix';
import { RIVER, RIVER_SPLINE } from '../layout';
import { packMeadowScatterInstances } from './meadowScatter';
import { loadUploadedProp, PROP_GROUND_SINK, type PropModelRef } from './propModels';
import { collectRiverEnds, isNearRiverEnd } from './riverEnds';
import { collectRiverBendStones } from './riverStones';
import { fordShare, sampleRiverHit, sampleRiverWaterHeight } from './valleyElevation';
import { densifyRiverPath, sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export const RIVER_BANK_PLANT_KINDS = ['iris', 'rush'] as const;

export type RiverBankPlantKind = (typeof RIVER_BANK_PLANT_KINDS)[number];

export type RiverBankPlantInstance = {
  kind: RiverBankPlantKind;
  x: number;
  y: number;
  z: number;
  yaw: number;
  height: number;
};

const MODELS: Record<RiverBankPlantKind, PropModelRef> = {
  iris: { id: 'r8-v5', url: '/models/r8-v5-iris-berge.glb' },
  rush: { id: 'r8-v7', url: '/models/r8-v7-jonc-berge.glb' },
};

export function riverBankPlantModel(kind: RiverBankPlantKind): PropModelRef {
  return MODELS[kind];
}

export function collectRiverBankPlants(field: ValleyHeightfield): RiverBankPlantInstance[] {
  const path = densifyRiverPath(RIVER_SPLINE, 8);
  const stones = collectRiverBendStones(field);
  const ends = collectRiverEnds(field);
  const plants: RiverBankPlantInstance[] = [];
  let traveled = 0;
  let nextAt = 2.4;

  for (let i = 1; i < path.length; i += 1) {
    const prev = path[i - 1];
    const point = path[i];
    if (!prev || !point) continue;
    traveled += Math.hypot(point.x - prev.x, point.z - prev.z);
    if (traveled < nextAt) continue;

    const tx = point.x - prev.x;
    const tz = point.z - prev.z;
    const length = Math.hypot(tx, tz) || 1;
    const px = -tz / length;
    const pz = tx / length;

    for (const side of [-1, 1] as const) {
      if (hash(point.x + side * 4.2, point.z - 1.7) < 0.18) continue;
      const kind: RiverBankPlantKind = hash(point.z + side * 2.8, point.x + 0.6) > 0.46 ? 'rush' : 'iris';
      const across =
        kind === 'rush'
          ? 2.02 + hash(point.x + side * 1.3, point.z) * 0.38
          : 2.18 + hash(point.z, point.x + side * 1.9) * 0.48;
      const x = point.x + px * across * side;
      const z = point.z + pz * across * side;
      const hit = sampleRiverHit(x, z);
      const water = sampleRiverWaterHeight(x, z);
      const ground = sampleValleyHeight(field, x, z);
      if (hit.dist <= RIVER.waterHalfWidth - 0.15 || hit.dist >= 2.85) continue;
      if (ground <= water - 0.24) continue;
      if (stones.some((stone) => Math.hypot(x - stone.x, z - stone.z) < 1.35)) continue;
      if (isNearRiverEnd(x, z, ends) || fordShare(hit) > 0) continue;

      plants.push({
        kind,
        x,
        y: ground,
        z,
        yaw: hash(point.z + side * 3.4, point.x - side) * Math.PI * 2,
        height:
          kind === 'rush'
            ? 0.82 + hash(point.x + 2.6, point.z + side) * 1.18
            : 0.46 + hash(point.x - 1.8, point.z + side * 2.2) * 0.62,
      });
    }

    nextAt += 2.2 + hash(point.x + 1.4, point.z) * 2.1;
  }

  return plants;
}

export async function spawnRiverBankPlants(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield
): Promise<void> {
  const placed = collectRiverBankPlants(field);

  for (const kind of RIVER_BANK_PLANT_KINDS) {
    const loaded = await loadUploadedProp(
      resourceManager,
      device,
      riverBankPlantModel(kind),
      kind === 'iris' ? 'iris' : 'rush'
    );
    resourceManager.uploadMesh(loaded.mesh);
    const meshHeight = Math.max(loaded.parsed.max[1] - loaded.parsed.min[1], 1e-5);
    const instances = placed
      .filter((plant) => plant.kind === kind)
      .map((plant) => {
        const scale = plant.height / meshHeight;
        return {
          x: plant.x,
          y: plant.y - loaded.parsed.min[1] * scale - PROP_GROUND_SINK,
          z: plant.z,
          yaw: plant.yaw,
          scale,
        };
      });
    spawnBankPlantBatch(scene, world, device, loaded.mesh, loaded.material, instances, kind);
  }
}

function spawnBankPlantBatch(
  scene: Scene,
  world: World,
  device: GPUDevice,
  mesh: Awaited<ReturnType<typeof loadUploadedProp>>['mesh'],
  material: Awaited<ReturnType<typeof loadUploadedProp>>['material'],
  instances: readonly { x: number; y: number; z: number; yaw: number; scale: number }[],
  kind: RiverBankPlantKind
): void {
  const capacity = Math.max(instances.length, 1);
  const buffer = device.createBuffer({
    label: `RiverBankPlants-${kind}`,
    size: capacity * 36 * 4,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
  });
  const packed = packMeadowScatterInstances(instances);
  if (packed.byteLength > 0) {
    device.queue.writeBuffer(buffer, 0, packed.buffer as ArrayBuffer, packed.byteOffset, packed.byteLength);
  }

  const node = new SceneNode(`RiverBankPlants-${kind}`, world);
  scene.add(node);
  const transform = world.getComponent(node.entityId, TransformComponent);
  if (transform) {
    vec3.set(transform.position, 0, 0, 0);
    transform.updateLocalTransform();
  }

  const instanced = new InstancedMeshComponent(
    mesh,
    material,
    buffer,
    instances.length,
    Number.POSITIVE_INFINITY,
    0,
    undefined,
    undefined,
    true
  );
  instanced.castShadow = false;
  world.addComponent(node.entityId, instanced);
}

function hash(x: number, z: number): number {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return value - Math.floor(value);
}
