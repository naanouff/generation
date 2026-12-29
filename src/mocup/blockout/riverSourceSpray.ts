import {
  Material,
  PrimitiveFactory,
  type ResourceManager,
  type Scene,
  type ShaderGraph,
  type World,
} from '@naanouff/w3dts-core';
import type { ParticleEmitterComponent, ParticleGraph } from '@naanouff/w3dts-particles';
import { createCampFireParticleMaterialOptions } from './campFire';
import type { RiverSourceWaterMesh } from './hutGlb';
import { particleFlowGraph, particleNode, spawnParticleEmitter } from './particleEmitters';

export type RiverSourceSprayPose = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
};

type Point = { x: number; y: number; z: number };

const STRIDE = 20;
const FALL_MAX_NORMAL_Y = 0.6;
const FALL_GAP = 0.006;
const SPRAY_PER_FALL = 40;
const SPRAY_LIFT = 0.12;

export function riverSourceSprayPositions(
  water: RiverSourceWaterMesh,
  pose: RiverSourceSprayPose
): Point[] {
  const cos = Math.cos(pose.yaw);
  const sin = Math.sin(pose.yaw);
  return fallFeet(water).map((foot) => ({
    x: pose.x + (foot.x * cos + foot.z * sin) * pose.scale,
    y: pose.y + foot.y * pose.scale + SPRAY_LIFT,
    z: pose.z + (-foot.x * sin + foot.z * cos) * pose.scale,
  }));
}

export function riverSourceSprayGraph(): ParticleGraph {
  const life = 1.1;
  return particleFlowGraph('river-source-spray', 'spray', [
    particleNode('emit', 'EmitPoint', {
      rate: 30,
      speed: 1.2,
      life,
      spread: 0.3,
      lateral: 0.45,
      colorR: 0.94,
      colorG: 0.97,
      colorB: 1,
      colorA: 0.6,
    }),
    particleNode('integrate', 'IntegrateEuler'),
    particleNode('gravity', 'ForceGravity', { gravity: -3.2 }),
    particleNode('kill', 'KillByAge', { maxAge: life }),
    particleNode('size', 'SizeOverLife', { startSize: 0.34, shrink: 0.2 }),
    particleNode('billboard', 'BillboardOutput', { flutter: 0.02 }),
    particleNode('out', 'ParticleOutput'),
  ]);
}

export function spawnRiverSourceSpray(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  graph: ShaderGraph,
  water: RiverSourceWaterMesh,
  pose: RiverSourceSprayPose
): ParticleEmitterComponent[] {
  const mesh = PrimitiveFactory.createQuad();
  resourceManager.uploadMesh(mesh);
  const material = new Material({
    ...createCampFireParticleMaterialOptions(graph),
    name: 'RiverSourceSprayParticle',
  });
  resourceManager.uploadMaterial(material);
  const spray = riverSourceSprayGraph();

  return riverSourceSprayPositions(water, pose).map((point, index) =>
    spawnParticleEmitter(scene, world, `RiverSourceSpray${index}`, mesh, material, spray, {
      ...point,
      maxParticles: SPRAY_PER_FALL,
    }).emitter
  );
}

function fallFeet(water: RiverSourceWaterMesh): Point[] {
  const centroids: Point[] = [];
  const { vertices, indices } = water;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i]! * STRIDE;
    const b = indices[i + 1]! * STRIDE;
    const c = indices[i + 2]! * STRIDE;
    const e1x = vertices[b]! - vertices[a]!;
    const e1y = vertices[b + 1]! - vertices[a + 1]!;
    const e1z = vertices[b + 2]! - vertices[a + 2]!;
    const e2x = vertices[c]! - vertices[a]!;
    const e2y = vertices[c + 1]! - vertices[a + 1]!;
    const e2z = vertices[c + 2]! - vertices[a + 2]!;
    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;
    const length = Math.hypot(nx, ny, nz);
    if (length < 1e-12 || Math.abs(ny) / length > FALL_MAX_NORMAL_Y) continue;
    centroids.push({
      x: (vertices[a]! + vertices[b]! + vertices[c]!) / 3,
      y: (vertices[a + 1]! + vertices[b + 1]! + vertices[c + 1]!) / 3,
      z: (vertices[a + 2]! + vertices[b + 2]! + vertices[c + 2]!) / 3,
    });
  }

  centroids.sort((p, q) => p.z - q.z);
  const falls: Point[][] = [];
  for (const point of centroids) {
    const current = falls[falls.length - 1];
    const last = current?.[current.length - 1];
    if (current && last && point.z - last.z < FALL_GAP) current.push(point);
    else falls.push([point]);
  }

  return falls.map((fall) => ({
    x: fall.reduce((sum, p) => sum + p.x, 0) / fall.length,
    y: Math.min(...fall.map((p) => p.y)),
    z: fall.reduce((sum, p) => sum + p.z, 0) / fall.length,
  }));
}
