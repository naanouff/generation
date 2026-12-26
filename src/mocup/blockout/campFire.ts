import {
  Material,
  PrimitiveFactory,
  type ResourceManager,
  type Scene,
  type ShaderGraph,
  type World,
} from '@naanouff/w3dts-core';
import { type ParticleGraph, type ParticleGraphNode } from '@naanouff/w3dts-particles';
import { vec3 } from 'gl-matrix';
import { CAMP } from '../layout';
import { particleFlowGraph, particleNode as node, spawnParticleEmitter } from './particleEmitters';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export const CAMP_FIRE_FLAME_COUNT = 72;
export const CAMP_FIRE_SMOKE_COUNT = 36;
export const CAMP_FIRE_FLAME_LIFT = 0.38;
export const CAMP_FIRE_SMOKE_LIFT = 0.88;

export type CampFireEmitterPose = {
  x: number;
  y: number;
  z: number;
};

export function campFireGraphs(): { flame: ParticleGraph; smoke: ParticleGraph } {
  return {
    flame: flameGraph(),
    smoke: smokeGraph(),
  };
}

export function campFireEmitterPoses(groundY: number): {
  flame: CampFireEmitterPose;
  smoke: CampFireEmitterPose;
} {
  return {
    flame: { x: CAMP.fire.x, y: groundY + CAMP_FIRE_FLAME_LIFT, z: CAMP.fire.z },
    smoke: { x: CAMP.fire.x, y: groundY + CAMP_FIRE_SMOKE_LIFT, z: CAMP.fire.z },
  };
}

export function createCampFireParticleMaterialOptions(graph: ShaderGraph) {
  return {
    name: 'CampFireParticle',
    shadingModel: 'unlit' as const,
    shaderGraph: graph,
    diffuseColor: vec3.fromValues(1, 1, 1),
    emissiveColor: vec3.fromValues(0, 0, 0),
    alphaMode: 'BLEND' as const,
    alphaCutoff: 0.02,
    doubleSided: true,
    properties: {
      baseColor: [1, 1, 1],
      alpha: 1,
      alphaCutoff: 0.02,
      cylindricalBillboard: true,
      tag: 'transparent',
    },
  };
}

export function spawnCampFire(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  graph: ShaderGraph,
  field: ValleyHeightfield
): void {
  const ground = sampleValleyHeight(field, CAMP.fire.x, CAMP.fire.z);
  const poses = campFireEmitterPoses(ground);
  const graphs = campFireGraphs();
  const mesh = PrimitiveFactory.createQuad();
  resourceManager.uploadMesh(mesh);
  const material = new Material(createCampFireParticleMaterialOptions(graph));
  resourceManager.uploadMaterial(material);

  spawnParticleEmitter(scene, world, 'CampFireFlame', mesh, material, graphs.flame, {
    ...poses.flame,
    maxParticles: CAMP_FIRE_FLAME_COUNT,
  });
  spawnParticleEmitter(scene, world, 'CampFireSmoke', mesh, material, graphs.smoke, {
    ...poses.smoke,
    maxParticles: CAMP_FIRE_SMOKE_COUNT,
  });
}

function flameGraph(): ParticleGraph {
  const life = 2.3;
  return campFireGraph('camp-fire-flame', [
    node('emit', 'EmitPoint', {
      rate: 28,
      speed: 0.22,
      life,
      spread: 0.16,
      lateral: 0.04,
      colorR: 1,
      colorG: 0.48,
      colorB: 0.06,
      colorA: 0.88,
    }),
    node('integrate', 'IntegrateEuler'),
    node('turbulence', 'ForceTurbulence', { strength: 0.06, frequency: 0.4 }),
    node('rise', 'ForceConstant', { ax: 0, ay: 0.08, az: 0, gustAmp: 0.04, gustFreq: 0.2 }),
    node('kill', 'KillByAge', { maxAge: life }),
    node('size', 'SizeOverLife', { startSize: 0.46, shrink: 0.38 }),
    node('billboard', 'BillboardOutput', { flutter: 0.03 }),
    node('out', 'ParticleOutput'),
  ]);
}

function smokeGraph(): ParticleGraph {
  const life = 8.2;
  return campFireGraph('camp-fire-smoke', [
    node('emit', 'EmitPoint', {
      rate: 5,
      speed: 0.05,
      life,
      spread: 0.12,
      lateral: 0.03,
      colorR: 0.72,
      colorG: 0.7,
      colorB: 0.68,
      colorA: 0.38,
    }),
    node('integrate', 'IntegrateEuler'),
    node('drag', 'ForceDrag', { drag: 0.18 }),
    node('turbulence', 'ForceTurbulence', { strength: 0.07, frequency: 0.12 }),
    node('rise', 'ForceConstant', { ax: 0.01, ay: 0.03, az: 0, gustAmp: 0.06, gustFreq: 0.1 }),
    node('kill', 'KillByAge', { maxAge: life }),
    node('size', 'SizeOverLife', { startSize: 0.52, shrink: 0.16 }),
    node('billboard', 'BillboardOutput', { flutter: 0.02 }),
    node('out', 'ParticleOutput'),
  ]);
}

function campFireGraph(id: string, nodes: ParticleGraphNode[]): ParticleGraph {
  return particleFlowGraph(id, 'campfire', nodes);
}
