import {
  Mesh,
  type ResourceManager,
  type Scene,
  type ShaderGraph,
  type World,
} from '@naanouff/w3dts-core';
import { RIVER_SPLINE } from '../layout';
import type { RiverLifeHandle } from './riverIce';
import { parseRiverSourceGlb } from './hutGlb';
import { valleySourceWaterMaterial } from './materials';
import { spawnRiverSourceSpray } from './riverSourceSpray';
import { fetchModelBuffer } from './modelPrefetch';
import { loadUploadedProp, PROP_GROUND_SINK, type PropModelRef } from './propModels';
import { spawnMesh } from './spawn';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export const RIVER_END_KINDS = ['source', 'mouth'] as const;

export type RiverEndKind = (typeof RIVER_END_KINDS)[number];

export type RiverEndPlacement = {
  kind: RiverEndKind;
  x: number;
  y: number;
  z: number;
  yaw: number;
  targetWidth: number;
};

const MODELS: Record<RiverEndKind, PropModelRef> = {
  source: { id: 'r8-l4', url: '/models/r8-l4-source-jardin.glb' },
  mouth: { id: 'r8-l5', url: '/models/r8-l5-fin-grotte.glb' },
};

const TARGET_WIDTH: Record<RiverEndKind, number> = {
  source: 12,
  mouth: 12.4,
};

export const RIVER_END_CLEARANCE = 6.4;
const GROTTO_MOUTH_UPSTREAM = 3;
const GROTTO_GROUND_SINK = 0.32;

export function riverEndModel(kind: RiverEndKind): PropModelRef {
  return MODELS[kind];
}

export function riverEndGroundSink(kind: RiverEndKind): number {
  return kind === 'mouth' ? GROTTO_GROUND_SINK : PROP_GROUND_SINK;
}

export function collectRiverEnds(field: ValleyHeightfield): RiverEndPlacement[] {
  const start = RIVER_SPLINE[0]!;
  const afterStart = RIVER_SPLINE[1]!;
  const beforeFinish = RIVER_SPLINE[RIVER_SPLINE.length - 2]!;
  const finish = RIVER_SPLINE[RIVER_SPLINE.length - 1]!;
  const mouth = pointUpstream(finish, beforeFinish, GROTTO_MOUTH_UPSTREAM);

  return [
    placeEnd(field, 'source', start.x, start.z, afterStart.x - start.x, afterStart.z - start.z),
    placeEnd(
      field,
      'mouth',
      mouth.x,
      mouth.z,
      beforeFinish.x - finish.x,
      beforeFinish.z - finish.z
    ),
  ];
}

export function isNearRiverEnd(
  x: number,
  z: number,
  ends: readonly RiverEndPlacement[],
  clearance = RIVER_END_CLEARANCE
): boolean {
  return ends.some((end) => Math.hypot(x - end.x, z - end.z) < clearance);
}

export async function spawnRiverEnds(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield,
  particleGraph: ShaderGraph
): Promise<RiverLifeHandle> {
  let spray: ReturnType<typeof spawnRiverSourceSpray> = [];
  for (const end of collectRiverEnds(field)) {
    const model = riverEndModel(end.kind);
    // Lu avant l’envoi au GPU, qui lâche le fichier : l’eau de la source est dedans.
    const file = await fetchModelBuffer(model.url);
    const loaded = await loadUploadedProp(resourceManager, device, model);
    const meshWidth = Math.max(
      loaded.parsed.max[0] - loaded.parsed.min[0],
      loaded.parsed.max[2] - loaded.parsed.min[2],
      1e-5
    );
    const scale = end.targetWidth / meshWidth;
    const pose = {
      x: end.x,
      y: end.y - loaded.parsed.min[1] * scale - riverEndGroundSink(end.kind),
      z: end.z,
      yaw: end.yaw,
      scale: [scale, scale, scale] as [number, number, number],
    };
    spawnMesh(scene, world, resourceManager, model.id, loaded.mesh, loaded.material, pose);

    if (end.kind !== 'source') continue;

    const source = parseRiverSourceGlb(file);
    spawnMesh(
      scene,
      world,
      resourceManager,
      'r8-l4-water',
      new Mesh(source.water.vertices, source.water.indices, 'r8-l4-water'),
      valleySourceWaterMaterial(resourceManager),
      pose
    );
    spray = spawnRiverSourceSpray(scene, world, resourceManager, particleGraph, source.water, {
      x: pose.x,
      y: pose.y,
      z: pose.z,
      yaw: pose.yaw,
      scale,
    });
  }

  return {
    setSeason(_bloom, frozen) {
      for (const emitter of spray) emitter.enabled = !frozen;
    },
  };
}

function placeEnd(
  field: ValleyHeightfield,
  kind: RiverEndKind,
  x: number,
  z: number,
  dirX: number,
  dirZ: number
): RiverEndPlacement {
  return {
    kind,
    x,
    y: sampleValleyHeight(field, x, z),
    z,
    yaw: Math.atan2(dirX, dirZ),
    targetWidth: TARGET_WIDTH[kind],
  };
}

function pointUpstream(
  finish: { x: number; z: number },
  beforeFinish: { x: number; z: number },
  distance: number
): { x: number; z: number } {
  const dirX = beforeFinish.x - finish.x;
  const dirZ = beforeFinish.z - finish.z;
  const length = Math.hypot(dirX, dirZ);
  const scale = length > 1e-5 ? distance / length : 0;
  return {
    x: finish.x + dirX * scale,
    z: finish.z + dirZ * scale,
  };
}
