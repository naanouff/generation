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
import { sampleRiverHit } from './valleyElevation';
import { densifyRiverPath, sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export const RIVER_STONE_KINDS = ['stone', 'pebble'] as const;

export type RiverStoneKind = (typeof RIVER_STONE_KINDS)[number];

export type RiverStoneInstance = {
  kind: RiverStoneKind;
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
};

const MODELS: Record<RiverStoneKind, PropModelRef> = {
  stone: { id: 'r8-l3', url: '/models/r8-l3-rocher-rive.glb' },
  pebble: { id: 'r8-r2', url: '/models/r8-r2-cailloux.glb' },
};

const TARGET_HEIGHT: Record<RiverStoneKind, number> = {
  stone: 0.3,
  pebble: 0.14,
};

export function riverStoneModel(kind: RiverStoneKind): PropModelRef {
  return MODELS[kind];
}

export function collectRiverStones(field: ValleyHeightfield): RiverStoneInstance[] {
  const path = densifyRiverPath(RIVER_SPLINE, 8);
  const stones: RiverStoneInstance[] = [];
  let traveled = 0;
  let nextAt = 5.5;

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
    const side = stones.length % 2 === 0 ? 1 : -1;
    const across = side * (0.45 + hash(point.x, point.z) * 0.85);
    const x = point.x + px * across;
    const z = point.z + pz * across;
    if (sampleRiverHit(x, z).dist >= RIVER.waterHalfWidth - 0.2) {
      nextAt += 4.2;
      continue;
    }

    const kind: RiverStoneKind = stones.length % 3 === 0 ? 'pebble' : 'stone';
    stones.push({
      kind,
      x,
      y: sampleValleyHeight(field, x, z),
      z,
      yaw: hash(point.z, point.x) * Math.PI * 2,
      scale: 0.88 + hash(point.x + 2.1, point.z) * 0.24,
    });
    nextAt += 5.4 + hash(point.x, point.z + 4.4) * 2.2;
    if (stones.length >= 14) break;
  }

  return stones;
}

export async function spawnRiverStones(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield
): Promise<void> {
  const placed = collectRiverStones(field);

  for (const kind of RIVER_STONE_KINDS) {
    const loaded = await loadUploadedProp(resourceManager, device, riverStoneModel(kind));
    resourceManager.uploadMesh(loaded.mesh);
    const meshHeight = Math.max(loaded.parsed.max[1] - loaded.parsed.min[1], 1e-5);
    const instances = placed
      .filter((stone) => stone.kind === kind)
      .map((stone) => {
        const scale = stone.scale * (TARGET_HEIGHT[kind] / meshHeight);
        return {
          kind,
          x: stone.x,
          y: stone.y - loaded.parsed.min[1] * scale - PROP_GROUND_SINK,
          z: stone.z,
          yaw: stone.yaw,
          scale,
        };
      });
    spawnStoneBatch(scene, world, device, loaded.mesh, loaded.material, instances, kind);
  }
}

function spawnStoneBatch(
  scene: Scene,
  world: World,
  device: GPUDevice,
  mesh: Awaited<ReturnType<typeof loadUploadedProp>>['mesh'],
  material: Awaited<ReturnType<typeof loadUploadedProp>>['material'],
  instances: readonly RiverStoneInstance[],
  kind: RiverStoneKind
): void {
  const capacity = Math.max(instances.length, 1);
  const buffer = device.createBuffer({
    label: `RiverStones-${kind}`,
    size: capacity * 36 * 4,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
  });
  const packed = packMeadowScatterInstances(instances);
  if (packed.byteLength > 0) {
    device.queue.writeBuffer(buffer, 0, packed.buffer as ArrayBuffer, packed.byteOffset, packed.byteLength);
  }

  const node = new SceneNode(`RiverStones-${kind}`, world);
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
  instanced.castShadow = true;
  world.addComponent(node.entityId, instanced);
}

function hash(x: number, z: number): number {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return value - Math.floor(value);
}
