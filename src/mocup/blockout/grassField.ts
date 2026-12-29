import {
  InstancedMeshComponent,
  SceneNode,
  TransformComponent,
  type Material,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { mat4, quat, vec3 } from 'gl-matrix';
import { type Rgb } from '../palette';
import { VALLEY_ORIGIN, VALLEY_WORLD_SIZE } from './valleyGraph';
import { createGrassTuftMesh } from './grassMesh';
import { groundWearBlocksGrass } from './groundWear';
import { grassReliefHeight } from './grassRelief';
import { sampleValleyGroundLook } from './valleyGroundLook';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export const GRASS_SPACING = 0.26;
export const GRASS_CHUNK_SIZE = 10;
export const GRASS_LOD_CAMERA_DISTANCE = 14;
export const GRASS_LOD_CHUNK_DISTANCE = 22;
export const GRASS_INSTANCE_STRIDE = 36;
export const GRASS_DRAW_DISTANCE_MIN = 8;
export const GRASS_DRAW_DISTANCE_MAX = 120;
export const GRASS_WIND_STRENGTH = 0.22;

export type GrassInstance = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  height: number;
  color: Rgb;
};

export type GrassChunk = {
  ix: number;
  iz: number;
  centerX: number;
  centerZ: number;
  radius: number;
  instances: GrassInstance[];
};

export type GrassLodHandle = {
  syncLod: (cameraDistance: number) => void;
  setVisible: (visible: boolean) => void;
  setDensity: (density: number) => void;
  setDrawDistance: (distance: number) => void;
  setWind: (enabled: boolean) => void;
  syncWear: (chunks?: ReadonlyArray<{ ix: number; iz: number }>) => void;
};

type ChunkBatches = {
  chunk: GrassChunk;
  source: GrassInstance[];
  near: InstancedMeshComponent;
  far: InstancedMeshComponent;
  nearBuffer: GPUBuffer;
  farBuffer: GPUBuffer;
};

export function liveGrassInstances(source: readonly GrassInstance[]): GrassInstance[] {
  return source.filter((instance) => !groundWearBlocksGrass(instance.x, instance.z));
}

export function collectGrassInstances(field: ValleyHeightfield): GrassInstance[] {
  const instances: GrassInstance[] = [];
  const start = VALLEY_ORIGIN + 1.2;
  const end = VALLEY_ORIGIN + VALLEY_WORLD_SIZE - 1.2;

  for (let z = start; z <= end; z += GRASS_SPACING) {
    for (let x = start; x <= end; x += GRASS_SPACING) {
      const jitterX = (hash(x, z) - 0.5) * GRASS_SPACING * 0.85;
      const jitterZ = (hash(x + 17.1, z - 9.3) - 0.5) * GRASS_SPACING * 0.85;
      const px = x + jitterX;
      const pz = z + jitterZ;
      const height = grassReliefHeight(px, pz);
      if (height <= 0) continue;
      instances.push({
        x: px,
        y: sampleValleyHeight(field, px, pz),
        z: pz,
        yaw: hash(px, pz) * Math.PI,
        height,
        color: sampleValleyGroundLook(px, pz),
      });
    }
  }

  return instances;
}

export function grassChunkId(x: number, z: number): { ix: number; iz: number } {
  return {
    ix: Math.floor((x - VALLEY_ORIGIN) / GRASS_CHUNK_SIZE),
    iz: Math.floor((z - VALLEY_ORIGIN) / GRASS_CHUNK_SIZE),
  };
}

export function partitionGrassChunks(instances: readonly GrassInstance[]): GrassChunk[] {
  const buckets = new Map<string, GrassInstance[]>();

  for (const instance of instances) {
    const id = grassChunkId(instance.x, instance.z);
    const key = `${id.ix}:${id.iz}`;
    const bucket = buckets.get(key);
    if (bucket) bucket.push(instance);
    else buckets.set(key, [instance]);
  }

  const chunks: GrassChunk[] = [];
  for (const [key, chunkInstances] of buckets) {
    const [ixText, izText] = key.split(':');
    const ix = Number(ixText);
    const iz = Number(izText);
    const minX = VALLEY_ORIGIN + ix * GRASS_CHUNK_SIZE;
    const minZ = VALLEY_ORIGIN + iz * GRASS_CHUNK_SIZE;
    chunks.push({
      ix,
      iz,
      centerX: minX + GRASS_CHUNK_SIZE * 0.5,
      centerZ: minZ + GRASS_CHUNK_SIZE * 0.5,
      radius: Math.hypot(GRASS_CHUNK_SIZE * 0.5, GRASS_CHUNK_SIZE * 0.5) + 0.6,
      instances: chunkInstances,
    });
  }

  return chunks;
}

export function grassChunkUsesFarLayer(
  cameraDistance: number,
  chunkDistanceToCamera: number
): boolean {
  return (
    cameraDistance < GRASS_LOD_CAMERA_DISTANCE && chunkDistanceToCamera >= GRASS_LOD_CHUNK_DISTANCE
  );
}

export function farGrassInstances(instances: readonly GrassInstance[]): GrassInstance[] {
  return instances.filter((instance) => hash(instance.x, instance.z) > 0.5);
}

export function clampGrassDensity(density: number): number {
  if (!Number.isFinite(density)) return 1;
  return Math.min(1, Math.max(0, density));
}

export function thinGrassInstances(
  instances: readonly GrassInstance[],
  density: number
): GrassInstance[] {
  const clamped = clampGrassDensity(density);
  if (clamped <= 0) return [];
  if (clamped >= 1) return [...instances];
  return instances.filter((instance) => hash(instance.x, instance.z) <= clamped);
}

export function clampGrassDrawDistance(distance: number): number {
  if (!Number.isFinite(distance)) return GRASS_DRAW_DISTANCE_MAX;
  return Math.min(GRASS_DRAW_DISTANCE_MAX, Math.max(GRASS_DRAW_DISTANCE_MIN, distance));
}

export function grassCullDistance(drawDistance: number): number {
  const clamped = clampGrassDrawDistance(drawDistance);
  return clamped >= GRASS_DRAW_DISTANCE_MAX ? Number.POSITIVE_INFINITY : clamped;
}

export function grassWindStrength(enabled: boolean): number {
  return enabled ? GRASS_WIND_STRENGTH : 0;
}

export function packGrassInstances(instances: readonly GrassInstance[]): Float32Array {
  const packed = new Float32Array(instances.length * GRASS_INSTANCE_STRIDE);
  const rotation = quat.create();
  const model = mat4.create();
  const inverse = mat4.create();
  const position = vec3.create();
  const scale = vec3.create();

  instances.forEach((instance, index) => {
    quat.fromEuler(rotation, 0, (instance.yaw * 180) / Math.PI, 0);
    vec3.set(position, instance.x, instance.y, instance.z);
    vec3.set(scale, 1, instance.height, 1);
    mat4.fromRotationTranslationScale(model, rotation, position, scale);
    mat4.invert(inverse, model);
    mat4.transpose(inverse, inverse);

    const offset = index * GRASS_INSTANCE_STRIDE;
    packed.set(model, offset);
    packed.set(inverse, offset + 16);
    packed[offset + 32] = instance.color[0];
    packed[offset + 33] = instance.color[1];
    packed[offset + 34] = instance.color[2];
    packed[offset + 35] = 1;
  });

  return packed;
}

export function spawnGrassField(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  material: Material,
  field: ValleyHeightfield
): GrassLodHandle {
  const tuft = createGrassTuftMesh();
  resourceManager.uploadMesh(tuft);
  const chunks = partitionGrassChunks(collectGrassInstances(field));
  const batches: ChunkBatches[] = [];
  let visible = true;
  let density = 1;
  let drawDistance = GRASS_DRAW_DISTANCE_MAX;
  let cameraDistance = 24;

  for (const chunk of chunks) {
    const near = spawnChunkBatch(
      scene,
      world,
      device,
      tuft,
      material,
      chunk,
      chunk.instances,
      `ValleyGrassNear${chunk.ix}_${chunk.iz}`
    );
    const farInstances = farGrassInstances(chunk.instances);
    const far = spawnChunkBatch(
      scene,
      world,
      device,
      tuft,
      material,
      chunk,
      farInstances,
      `ValleyGrassFar${chunk.ix}_${chunk.iz}`
    );
    batches.push({
      chunk,
      source: chunk.instances,
      near: near.instanced,
      far: far.instanced,
      nearBuffer: near.buffer,
      farBuffer: far.buffer,
    });
  }

  const liveInstances = (batch: ChunkBatches): GrassInstance[] => liveGrassInstances(batch.source);

  const writeBatch = (batch: ChunkBatches): void => {
    batch.chunk.instances = liveInstances(batch);
    const nearInstances = visible ? thinGrassInstances(batch.chunk.instances, density) : [];
    const farInstances = farGrassInstances(nearInstances);
    writeInstances(device, batch.nearBuffer, batch.near, nearInstances);
    writeInstances(device, batch.farBuffer, batch.far, farInstances);
  };

  const applyCull = (): void => {
    const cull = grassCullDistance(drawDistance);
    for (const batch of batches) {
      batch.near.cullDistance = cull;
      batch.far.cullDistance = cull;
      batch.near.instancedCullWhenDistGte =
        cameraDistance < GRASS_LOD_CAMERA_DISTANCE ? GRASS_LOD_CHUNK_DISTANCE : undefined;
      batch.far.instancedCullWhenDistLt =
        cameraDistance < GRASS_LOD_CAMERA_DISTANCE ? GRASS_LOD_CHUNK_DISTANCE : 1e9;
    }
  };

  const handle: GrassLodHandle = {
    syncLod(nextCameraDistance: number) {
      cameraDistance = nextCameraDistance;
      applyCull();
    },
    setVisible(nextVisible: boolean) {
      visible = nextVisible;
      for (const batch of batches) writeBatch(batch);
    },
    setDensity(nextDensity: number) {
      density = clampGrassDensity(nextDensity);
      for (const batch of batches) writeBatch(batch);
    },
    setDrawDistance(nextDistance: number) {
      drawDistance = clampGrassDrawDistance(nextDistance);
      applyCull();
    },
    setWind(enabled: boolean) {
      material.properties.set('windStrength', grassWindStrength(enabled));
      resourceManager.updateMaterialUniforms(material);
    },
    syncWear(chunks) {
      const keys = chunks
        ? new Set(chunks.map((chunk) => `${chunk.ix}:${chunk.iz}`))
        : null;
      for (const batch of batches) {
        if (keys && !keys.has(`${batch.chunk.ix}:${batch.chunk.iz}`)) continue;
        writeBatch(batch);
      }
    },
  };
  handle.syncLod(24);
  return handle;
}

function spawnChunkBatch(
  scene: Scene,
  world: World,
  device: GPUDevice,
  mesh: ReturnType<typeof createGrassTuftMesh>,
  material: Material,
  chunk: GrassChunk,
  instances: readonly GrassInstance[],
  name: string
): { instanced: InstancedMeshComponent; buffer: GPUBuffer } {
  const capacity = Math.max(chunk.instances.length, 1);
  const buffer = device.createBuffer({
    label: name,
    size: capacity * GRASS_INSTANCE_STRIDE * 4,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
  });

  const node = new SceneNode(name, world);
  scene.add(node);
  const transform = world.getComponent(node.entityId, TransformComponent);
  if (transform) {
    vec3.set(transform.position, chunk.centerX, 0, chunk.centerZ);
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
    false
  );
  instanced.instancedBoundingRadius = chunk.radius;
  instanced.castShadow = false;
  world.addComponent(node.entityId, instanced);
  writeInstances(device, buffer, instanced, instances);
  return { instanced, buffer };
}

function writeInstances(
  device: GPUDevice,
  buffer: GPUBuffer,
  instanced: InstancedMeshComponent,
  instances: readonly GrassInstance[]
): void {
  const packed = packGrassInstances(instances);
  if (packed.byteLength > 0) {
    device.queue.writeBuffer(buffer, 0, packed.buffer as ArrayBuffer, packed.byteOffset, packed.byteLength);
  }
  instanced.instanceCount = instances.length;
}

function hash(x: number, z: number): number {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return value - Math.floor(value);
}
