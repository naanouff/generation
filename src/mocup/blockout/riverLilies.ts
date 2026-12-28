import {
  InstancedMeshComponent,
  SceneNode,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { vec3 } from 'gl-matrix';
import { ownShare } from '../../gameView/seasonLook';
import { RIVER, RIVER_SPLINE } from '../layout';
import { setValleyWaterFloaters, WATER_LILY_SLOTS } from './materials';
import { packMeadowScatterInstances } from './meadowScatter';
import { loadUploadedProp, type PropModelRef } from './propModels';
import type { RiverLifeHandle } from './riverIce';
import { collectRiverEnds, isNearRiverEnd } from './riverEnds';
import { collectRiverBendStones } from './riverStones';
import { fordShare, sampleRiverHit, sampleRiverWaterHeight } from './valleyElevation';
import { densifyRiverPath, type ValleyHeightfield } from './valleyHeight';
import { sampleValleyWaterVertexWave } from './valleyWaterLook';

export type RiverLilyInstance = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
};

const LILY_MODEL: PropModelRef = { id: 'r8-v6', url: '/models/r8-v6-nenuphar.glb' };
const LILY_TARGET_WIDTH = 0.74;
const LILY_WATER_LIFT = 0.025;

export function riverLilyModel(): PropModelRef {
  return LILY_MODEL;
}

export function sampleRiverLilyBob(x: number, z: number, time: number): number {
  return sampleValleyWaterVertexWave(x, z, time);
}

export function collectRiverLilies(field: ValleyHeightfield): RiverLilyInstance[] {
  const path = densifyRiverPath(RIVER_SPLINE, 8);
  const stones = collectRiverBendStones(field);
  const ends = collectRiverEnds(field);
  const lilies: RiverLilyInstance[] = [];
  let traveled = 0;
  let nextAt = 6.5;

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
    const side = lilies.length % 2 === 0 ? 1 : -1;
    const across = side * (1.05 + hash(point.x, point.z) * 0.55);
    const x = point.x + px * across;
    const z = point.z + pz * across;
    if (sampleRiverHit(x, z).dist >= RIVER.waterHalfWidth - 0.25) {
      nextAt += 3.4;
      continue;
    }
    if (stones.some((stone) => Math.hypot(x - stone.x, z - stone.z) < 1.25)) {
      nextAt += 2.8;
      continue;
    }
    if (isNearRiverEnd(x, z, ends) || fordShare(sampleRiverHit(x, z)) > 0) {
      nextAt += 2.8;
      continue;
    }

    lilies.push({
      x,
      y: sampleRiverWaterHeight(x, z) + LILY_WATER_LIFT,
      z,
      yaw: hash(point.z, point.x) * Math.PI * 2,
      scale: 0.82 + hash(point.x + 3.2, point.z) * 0.36,
    });
    nextAt += 7.6 + hash(point.x, point.z + 2.4) * 2.8;
    if (lilies.length >= WATER_LILY_SLOTS) break;
  }

  return lilies;
}

export async function spawnRiverLilies(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield
): Promise<RiverLifeHandle> {
  const placed = collectRiverLilies(field);
  const loaded = await loadUploadedProp(resourceManager, device, riverLilyModel(), undefined, 'lily');
  resourceManager.uploadMesh(loaded.mesh);
  const meshWidth = Math.max(loaded.parsed.max[0] - loaded.parsed.min[0], loaded.parsed.max[2] - loaded.parsed.min[2], 1e-5);
  const instances = placed.map((lily) => {
    const scale = lily.scale * (LILY_TARGET_WIDTH / meshWidth);
    return {
      x: lily.x,
      y: lily.y - loaded.parsed.min[1] * scale,
      z: lily.z,
      yaw: lily.yaw,
      scale,
    };
  });

  const capacity = Math.max(instances.length, 1);
  const buffer = device.createBuffer({
    label: 'RiverLilies',
    size: capacity * 36 * 4,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
  });
  const write = (bloom: number): void => {
    const shown = instances.map((lily, index) => ({ ...lily, scale: lily.scale * ownShare(bloom, hash(index, 3.7)) }));
    setValleyWaterFloaters(
      resourceManager,
      0,
      placed.map((lily, index) => [lily.x, lily.z, lilyRadius(lily) * ownShare(bloom, hash(index, 3.7)), 0])
    );
    const packed = packMeadowScatterInstances(shown);
    if (packed.byteLength > 0) {
      device.queue.writeBuffer(buffer, 0, packed.buffer as ArrayBuffer, packed.byteOffset, packed.byteLength);
    }
  };
  write(1);

  const node = new SceneNode('RiverLilies', world);
  scene.add(node);
  const transform = world.getComponent(node.entityId, TransformComponent);
  if (transform) {
    vec3.set(transform.position, 0, 0, 0);
    transform.updateLocalTransform();
  }

  const instanced = new InstancedMeshComponent(
    loaded.mesh,
    loaded.material,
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

  return {
    setSeason(bloom) {
      write(bloom);
      instanced.instanceCount = bloom > 0 ? instances.length : 0;
    },
  };
}

function lilyRadius({ scale }: RiverLilyInstance): number {
  return (scale * LILY_TARGET_WIDTH) / 2;
}

function hash(x: number, z: number): number {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return value - Math.floor(value);
}
