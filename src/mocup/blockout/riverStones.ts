import {
  InstancedMeshComponent,
  SceneNode,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { vec3 } from 'gl-matrix';
import { RIVER, RIVER_FORD, RIVER_SPLINE } from '../layout';
import { packMeadowScatterInstances } from './meadowScatter';
import { loadUploadedProp, PROP_GROUND_SINK, type PropModelRef } from './propModels';
import { collectRiverEnds, isNearRiverEnd } from './riverEnds';
import { sampleRiverHit } from './valleyElevation';
import { densifyRiverPath, sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export type RiverStoneInstance = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
};

export type RiverBendStone = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  height: number;
};

const PEBBLE_MODEL: PropModelRef = { id: 'r8-r2', url: '/models/r8-r2-cailloux.glb' };
const PEBBLE_HEIGHT = 0.14;

const BEND_OUTSIDE_OFFSET = 2.35;
const SHARP_BEND_RAD = (15 * Math.PI) / 180;

export function riverStoneModel(): PropModelRef {
  return PEBBLE_MODEL;
}

/** Un gros bloc à l’extérieur de chaque coude : l’eau écume autour, et le camp peut l’exploiter. */
export function collectRiverBendStones(field: ValleyHeightfield): RiverBendStone[] {
  const stones: RiverBendStone[] = [];

  for (let i = 1; i < RIVER_SPLINE.length - 1; i += 1) {
    const prev = RIVER_SPLINE[i - 1];
    const bend = RIVER_SPLINE[i];
    const next = RIVER_SPLINE[i + 1];
    if (!prev || !bend || !next) continue;

    const inX = bend.x - prev.x;
    const inZ = bend.z - prev.z;
    const outX = next.x - bend.x;
    const outZ = next.z - bend.z;
    const inLen = Math.hypot(inX, inZ) || 1;
    const outLen = Math.hypot(outX, outZ) || 1;
    const ix = inX / inLen;
    const iz = inZ / inLen;
    const ox = outX / outLen;
    const oz = outZ / outLen;
    const cross = ix * oz - iz * ox;
    const angle = Math.acos(Math.max(-1, Math.min(1, ix * ox + iz * oz)));
    if (angle < SHARP_BEND_RAD) continue;

    const tx = ix + ox;
    const tz = iz + oz;
    const tangent = Math.hypot(tx, tz) || 1;
    const outsideX = cross < 0 ? -tz / tangent : tz / tangent;
    const outsideZ = cross < 0 ? tx / tangent : -tx / tangent;
    const x = bend.x + outsideX * BEND_OUTSIDE_OFFSET;
    const z = bend.z + outsideZ * BEND_OUTSIDE_OFFSET;
    stones.push({
      x,
      y: sampleValleyHeight(field, x, z),
      z,
      yaw: 0.4 + stones.length * 1.9 + hash(bend.x, bend.z) * 0.55,
      height: 0.56 + hash(bend.x + 1.7, bend.z - 0.8) * 0.4,
    });
  }

  return stones;
}

export function collectRiverStones(field: ValleyHeightfield): RiverStoneInstance[] {
  const path = densifyRiverPath(RIVER_SPLINE, 8);
  const ends = collectRiverEnds(field);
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
    if (isNearRiverEnd(x, z, ends)) {
      nextAt += 4.2;
      continue;
    }

    stones.push({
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

/** Galets serrés en travers du lit : ils montrent où passer. */
export function collectFordStones(field: ValleyHeightfield): RiverStoneInstance[] {
  const stones: RiverStoneInstance[] = [];
  for (let across = -2.1; across <= 2.1; across += 0.42) {
    for (const row of [-1, 0, 1]) {
      const x = RIVER_FORD.x + across + (hash(across, row) - 0.5) * 0.3;
      const z = RIVER_FORD.z + row * 0.8 + (hash(row, across) - 0.5) * 0.5;
      stones.push({
        x,
        y: sampleValleyHeight(field, x, z),
        z,
        yaw: hash(z, x) * Math.PI * 2,
        scale: 0.8 + hash(x + 1.3, z) * 0.7,
      });
    }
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
  const loaded = await loadUploadedProp(resourceManager, device, riverStoneModel());
  resourceManager.uploadMesh(loaded.mesh);
  const meshHeight = Math.max(loaded.parsed.max[1] - loaded.parsed.min[1], 1e-5);
  const instances = [...collectRiverStones(field), ...collectFordStones(field)].map((stone) => {
    const scale = stone.scale * (PEBBLE_HEIGHT / meshHeight);
    return { ...stone, y: stone.y - loaded.parsed.min[1] * scale - PROP_GROUND_SINK, scale };
  });
  spawnStoneBatch(scene, world, device, loaded.mesh, loaded.material, instances);
}

function spawnStoneBatch(
  scene: Scene,
  world: World,
  device: GPUDevice,
  mesh: Awaited<ReturnType<typeof loadUploadedProp>>['mesh'],
  material: Awaited<ReturnType<typeof loadUploadedProp>>['material'],
  instances: readonly RiverStoneInstance[]
): void {
  const capacity = Math.max(instances.length, 1);
  const buffer = device.createBuffer({
    label: 'RiverStones',
    size: capacity * 36 * 4,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
  });
  const packed = packMeadowScatterInstances(instances);
  if (packed.byteLength > 0) {
    device.queue.writeBuffer(buffer, 0, packed.buffer as ArrayBuffer, packed.byteOffset, packed.byteLength);
  }

  const node = new SceneNode('RiverStones', world);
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
