import {
  InstancedMeshComponent,
  Mesh,
  SceneNode,
  TransformComponent,
  type Material,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { mat4, quat, vec3 } from 'gl-matrix';
import { ownShare } from '../../gameView/seasonLook';
import { grassCover } from './grassRelief';
import { groundWearBlocksGrass, onGrassFreeSpot } from './groundWear';
import { loadUploadedProp, PROP_GROUND_SINK, type PropModelRef } from './propModels';
import { VALLEY_ORIGIN, VALLEY_WORLD_SIZE } from './valleyGraph';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

/** Étendue d’une touffe de fleurs ou d’un lot de cailloux : elle ne déborde pas sous un ouvrage. */
const CLUSTER_REACH = 0.35;

export const MEADOW_SCATTER_KINDS = ['pebble', 'flower'] as const;
export const MEADOW_SCATTER_STRIDE = 36;

export type MeadowScatterKind = (typeof MEADOW_SCATTER_KINDS)[number];

export type MeadowScatterInstance = {
  kind: MeadowScatterKind;
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
};

type ScatterSpec = {
  kind: MeadowScatterKind;
  model: PropModelRef;
  spacing: number;
  keep: number;
  targetHeight: number;
  seed: number;
  castShadow: boolean;
};

const SCATTER: ScatterSpec[] = [
  {
    kind: 'pebble',
    model: { id: 'r8-r2', url: '/models/r8-r2-cailloux.glb' },
    spacing: 2.8,
    keep: 0.55,
    targetHeight: 0.12,
    seed: 3.1,
    castShadow: false,
  },
  {
    kind: 'flower',
    model: { id: 'r8-v4', url: '/models/r8-v4-fleurs.glb' },
    spacing: 3.6,
    keep: 0.48,
    targetHeight: 0.2,
    seed: 8.7,
    castShadow: false,
  },
];

export function meadowScatterSways(kind: MeadowScatterKind): boolean {
  return kind === 'flower';
}

export function meadowScatterModel(kind: MeadowScatterKind): PropModelRef {
  const spec = SCATTER.find((entry) => entry.kind === kind);
  if (!spec) {
    throw new Error(`Le semis ${kind} est inconnu.`);
  }
  return spec.model;
}

export function collectMeadowScatter(field: ValleyHeightfield): MeadowScatterInstance[] {
  const instances: MeadowScatterInstance[] = [];
  for (const spec of SCATTER) {
    instances.push(...collectKind(field, spec));
  }
  return instances;
}

export function liveMeadowScatter(
  placed: readonly MeadowScatterInstance[]
): MeadowScatterInstance[] {
  return placed.filter(({ x, z }) => !groundWearBlocksGrass(x, z) && !onGrassFreeSpot(x, z, CLUSTER_REACH));
}

export type PackedInstancePose = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
  /** Teinte d’un objet, ou vie d’une plante : vigueur, feuilles, nuance d’automne. */
  color?: readonly [number, number, number];
};

export function packMeadowScatterInstances(instances: readonly PackedInstancePose[]): Float32Array {
  const packed = new Float32Array(instances.length * MEADOW_SCATTER_STRIDE);
  const rotation = quat.create();
  const model = mat4.create();
  const inverse = mat4.create();
  const position = vec3.create();
  const scale = vec3.create();

  instances.forEach((instance, index) => {
    quat.fromEuler(rotation, 0, (instance.yaw * 180) / Math.PI, 0);
    vec3.set(position, instance.x, instance.y, instance.z);
    vec3.set(scale, instance.scale, instance.scale, instance.scale);
    mat4.fromRotationTranslationScale(model, rotation, position, scale);
    mat4.invert(inverse, model);
    mat4.transpose(inverse, inverse);

    const offset = index * MEADOW_SCATTER_STRIDE;
    packed.set(model, offset);
    packed.set(inverse, offset + 16);
    packed.set(instance.color ?? [1, 1, 1], offset + 32);
    packed[offset + 35] = 1;
  });

  return packed;
}

export type MeadowScatterHandle = {
  syncWear: () => void;
  /** Les fleurs se fanent en automne et reviennent au printemps, chacune à son heure. */
  setBloom: (share: number) => void;
};

type ScatterBatch = {
  spec: ScatterSpec;
  meshHeight: number;
  minY: number;
  instanced: InstancedMeshComponent;
  buffer: GPUBuffer;
};

export async function spawnMeadowScatter(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield
): Promise<MeadowScatterHandle> {
  const batches: ScatterBatch[] = [];
  const placed = collectMeadowScatter(field);

  for (const spec of SCATTER) {
    const loaded = await loadUploadedProp(
      resourceManager,
      device,
      spec.model,
      spec.kind === 'flower' ? spec.kind : undefined
    );
    resourceManager.uploadMesh(loaded.mesh);
    const meshHeight = Math.max(loaded.parsed.max[1] - loaded.parsed.min[1], 1e-5);
    const instances = scatterInstances(placed, spec, meshHeight, loaded.parsed.min[1]);
    batches.push(
      spawnScatterBatch(
        scene,
        world,
        device,
        loaded.mesh,
        loaded.material,
        instances,
        spec,
        meshHeight,
        loaded.parsed.min[1]
      )
    );
  }

  let bloom = 1;
  const handle: MeadowScatterHandle = {
    setBloom(share) {
      if (share === bloom) return;
      bloom = share;
      handle.syncWear();
    },
    syncWear() {
      const live = inBloom(liveMeadowScatter(placed), bloom);
      for (const batch of batches) {
        const instances = scatterInstances(live, batch.spec, batch.meshHeight, batch.minY).slice(
          0,
          Math.floor(batch.buffer.size / (MEADOW_SCATTER_STRIDE * 4))
        );
        const packed = packMeadowScatterInstances(instances);
        if (packed.byteLength > 0) {
          device.queue.writeBuffer(
            batch.buffer,
            0,
            packed.buffer as ArrayBuffer,
            packed.byteOffset,
            packed.byteLength
          );
        }
        batch.instanced.instanceCount = instances.length;
      }
    },
  };
  return handle;
}

export function inBloom(placed: readonly MeadowScatterInstance[], bloom: number): MeadowScatterInstance[] {
  return placed
    .map((instance) =>
      instance.kind === 'flower'
        ? { ...instance, scale: instance.scale * ownShare(bloom, hash(instance.x, instance.z)) }
        : instance
    )
    .filter((instance) => instance.scale > 0);
}

function scatterInstances(
  placed: readonly MeadowScatterInstance[],
  spec: ScatterSpec,
  meshHeight: number,
  minY: number
): MeadowScatterInstance[] {
  return placed
    .filter((instance) => instance.kind === spec.kind)
    .map((instance) => {
      const scale = instance.scale * (spec.targetHeight / meshHeight);
      return {
        ...instance,
        y: instance.y - minY * scale - PROP_GROUND_SINK,
        scale,
      };
    });
}

function collectKind(field: ValleyHeightfield, spec: ScatterSpec): MeadowScatterInstance[] {
  const instances: MeadowScatterInstance[] = [];
  const start = VALLEY_ORIGIN + 1.2;
  const end = VALLEY_ORIGIN + VALLEY_WORLD_SIZE - 1.2;

  for (let z = start; z <= end; z += spec.spacing) {
    for (let x = start; x <= end; x += spec.spacing) {
      const jitterX = (hash(x + spec.seed, z) - 0.5) * spec.spacing * 0.8;
      const jitterZ = (hash(x, z + spec.seed) - 0.5) * spec.spacing * 0.8;
      const px = x + jitterX;
      const pz = z + jitterZ;
      if (grassCover(px, pz) <= 0) continue;
      if (hash(px + spec.seed, pz - spec.seed) > spec.keep) continue;
      instances.push({
        kind: spec.kind,
        x: px,
        y: sampleValleyHeight(field, px, pz),
        z: pz,
        yaw: hash(px, pz + spec.seed) * Math.PI * 2,
        scale: 0.86 + hash(px - spec.seed, pz) * 0.28,
      });
    }
  }

  return instances;
}

function spawnScatterBatch(
  scene: Scene,
  world: World,
  device: GPUDevice,
  mesh: Mesh,
  material: Material,
  instances: readonly MeadowScatterInstance[],
  spec: ScatterSpec,
  meshHeight: number,
  minY: number
): ScatterBatch {
  const capacity = Math.max(instances.length, 1);
  const buffer = device.createBuffer({
    label: `MeadowScatter-${spec.kind}`,
    size: capacity * MEADOW_SCATTER_STRIDE * 4,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
  });
  const packed = packMeadowScatterInstances(instances);
  if (packed.byteLength > 0) {
    device.queue.writeBuffer(buffer, 0, packed.buffer as ArrayBuffer, packed.byteOffset, packed.byteLength);
  }

  const node = new SceneNode(`MeadowScatter-${spec.kind}`, world);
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
    spec.castShadow
  );
  instanced.castShadow = spec.castShadow;
  world.addComponent(node.entityId, instanced);
  return { spec, meshHeight, minY, instanced, buffer };
}

function hash(x: number, z: number): number {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return value - Math.floor(value);
}
