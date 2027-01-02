import {
  Material,
  PrimitiveFactory,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type SceneNode,
  type ShaderGraph,
  type World,
} from '@naanouff/w3dts-core';
import type { ParticleGraph } from '@naanouff/w3dts-particles';
import { vec3 } from 'gl-matrix';
import { FIRE_LIFE_NODE, registerFireLifeNode } from './fireLifeNode';
import { applyMeshVisibility } from './meshVisibility';
import { particleFlowGraph, particleNode as node, spawnParticleEmitter } from './particleEmitters';
import { spawnMesh } from './spawn';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

registerFireLifeNode();

export { FIRE_LIFE_NODE };

export const CAMP_FIRE_SPARK_COUNT = 28;
export const CAMP_FIRE_SMOKE_COUNT = 56;

const FLAME_WIDTH = 1.3;
const FLAME_HEIGHT = 1.6;
const FLAME_FOOT = 0.06;
const SPARK_LIFT = 0.45;
const SMOKE_LIFT = 0.95;

export type CampFireEmitterPose = {
  x: number;
  y: number;
  z: number;
};

export type CampFireLook = 'camp_flame_look' | 'camp_spark_look' | 'camp_smoke_look' | 'storm_smoke_look';

export type ParticleLook = CampFireLook | 'weather_fall_look' | 'weather_splash_look' | 'ember_look' | 'spray_look' | 'dust_look' | 'impact_look';

export function campFireGraphs(): { sparks: ParticleGraph; smoke: ParticleGraph } {
  return {
    sparks: sparksGraph(),
    smoke: smokeGraph(),
  };
}

export function campFireEmitterPoses(fire: CampFireEmitterPose): {
  flame: CampFireEmitterPose;
  sparks: CampFireEmitterPose;
  smoke: CampFireEmitterPose;
} {
  return {
    flame: { x: fire.x, y: fire.y + FLAME_FOOT + FLAME_HEIGHT / 2, z: fire.z },
    sparks: { x: fire.x, y: fire.y + SPARK_LIFT, z: fire.z },
    smoke: { x: fire.x, y: fire.y + SMOKE_LIFT, z: fire.z },
  };
}

/** Le troisième argument du dessin : l’heure de l’animation, ou une propriété du matériau. */
export function particleLookGraph(look: ParticleLook, amount?: number): ShaderGraph {
  const position = { x: 0, y: 0 };
  return {
    id: `ParticleLook_${look}`,
    properties: amount === undefined ? {} : { amount: { type: 'f32', defaultValue: amount, name: 'Amount' } },
    nodes: [
      { id: 'uv', type: 'GetUV', position, stage: 'fragment', inputs: [], outputs: [{ id: 'uv', name: 'UV', dataType: 'vec2f' }] },
      { id: 'life', type: 'VertexColor', position, stage: 'fragment', inputs: [], outputs: [{ id: 'color', name: 'Color', dataType: 'vec4f' }] },
      {
        id: 'time',
        type: amount === undefined ? 'Time' : 'Property',
        position,
        stage: 'common',
        data: amount === undefined ? undefined : { propertyName: 'amount' },
        inputs: [],
        outputs: [{ id: 'out', name: 'Out', dataType: 'f32' }],
      },
      {
        id: 'look',
        type: 'CustomFunction',
        position,
        stage: 'fragment',
        data: { functionName: look },
        inputs: [
          { id: 'uv', name: 'UV', dataType: 'vec2f' },
          { id: 'life', name: 'Life', dataType: 'vec4f' },
          { id: 'time', name: 'Time', dataType: 'f32' },
        ],
        outputs: [{ id: 'out', name: 'Look', dataType: 'vec4f' }],
      },
      {
        id: 'split',
        type: 'SplitVec4',
        position,
        stage: 'fragment',
        inputs: [{ id: 'in', name: 'In', dataType: 'vec4f' }],
        outputs: [
          { id: 'x', name: 'R', dataType: 'f32' },
          { id: 'y', name: 'G', dataType: 'f32' },
          { id: 'z', name: 'B', dataType: 'f32' },
          { id: 'w', name: 'A', dataType: 'f32' },
        ],
      },
      {
        id: 'rgb',
        type: 'CombineVec3',
        position,
        stage: 'fragment',
        inputs: [
          { id: 'x', name: 'X', dataType: 'f32' },
          { id: 'y', name: 'Y', dataType: 'f32' },
          { id: 'z', name: 'Z', dataType: 'f32' },
        ],
        outputs: [{ id: 'out', name: 'Out', dataType: 'vec3f' }],
      },
      {
        id: 'master',
        type: 'UnlitMasterNode',
        position,
        stage: 'fragment',
        inputs: [
          { id: 'albedo', name: 'Albedo', dataType: 'vec3f' },
          { id: 'alpha', name: 'Alpha', dataType: 'f32' },
        ],
        outputs: [],
      },
    ],
    connections: [
      { fromNodeId: 'uv', fromSocketId: 'uv', toNodeId: 'look', toSocketId: 'uv' },
      { fromNodeId: 'life', fromSocketId: 'color', toNodeId: 'look', toSocketId: 'life' },
      { fromNodeId: 'time', fromSocketId: 'out', toNodeId: 'look', toSocketId: 'time' },
      { fromNodeId: 'look', fromSocketId: 'out', toNodeId: 'split', toSocketId: 'in' },
      { fromNodeId: 'split', fromSocketId: 'x', toNodeId: 'rgb', toSocketId: 'x' },
      { fromNodeId: 'split', fromSocketId: 'y', toNodeId: 'rgb', toSocketId: 'y' },
      { fromNodeId: 'split', fromSocketId: 'z', toNodeId: 'rgb', toSocketId: 'z' },
      { fromNodeId: 'rgb', fromSocketId: 'out', toNodeId: 'master', toSocketId: 'albedo' },
      { fromNodeId: 'split', fromSocketId: 'w', toNodeId: 'master', toSocketId: 'alpha' },
    ],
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

export type CampFireHandle = {
  follow: (fire: { x: number; z: number } | null) => void;
};

export function spawnCampFire(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield
): CampFireHandle {
  const graphs = campFireGraphs();
  const mesh = PrimitiveFactory.createQuad();
  resourceManager.uploadMesh(mesh);
  const start = campFireEmitterPoses({ x: 0, y: 0, z: 0 });
  const flame = spawnMesh(
    scene,
    world,
    resourceManager,
    'CampFireFlame',
    mesh,
    fireMaterial(resourceManager, 'camp_flame_look'),
    { ...start.flame, scale: [FLAME_WIDTH, FLAME_HEIGHT, 1] }
  );
  const smoke = spawnParticleEmitter(
    scene,
    world,
    'CampFireSmoke',
    mesh,
    fireMaterial(resourceManager, 'camp_smoke_look'),
    graphs.smoke,
    { ...start.smoke, maxParticles: CAMP_FIRE_SMOKE_COUNT }
  );
  const sparks = spawnParticleEmitter(
    scene,
    world,
    'CampFireSparks',
    mesh,
    fireMaterial(resourceManager, 'camp_spark_look'),
    graphs.sparks,
    { ...start.sparks, maxParticles: CAMP_FIRE_SPARK_COUNT }
  );
  const setLit = (lit: boolean): void => {
    applyMeshVisibility(world, flame, lit, false);
    sparks.emitter.enabled = lit;
    smoke.emitter.enabled = lit;
  };
  setLit(false);

  return {
    follow(fire) {
      setLit(fire !== null);
      if (!fire) return;
      const poses = campFireEmitterPoses({ ...fire, y: sampleValleyHeight(field, fire.x, fire.z) });
      moveNode(world, flame, poses.flame);
      moveNode(world, sparks.node, poses.sparks);
      moveNode(world, smoke.node, poses.smoke);
    },
  };
}

function fireMaterial(resourceManager: ResourceManager, look: CampFireLook): Material {
  const material = new Material({
    ...createCampFireParticleMaterialOptions(particleLookGraph(look)),
    name: `CampFire_${look}`,
  });
  resourceManager.uploadMaterial(material);
  return material;
}

function moveNode(world: World, node: SceneNode, to: CampFireEmitterPose): void {
  const transform = world.getComponent(node.entityId, TransformComponent);
  if (!transform) return;
  vec3.set(transform.position, to.x, to.y, to.z);
  transform.updateLocalTransform();
}

function sparksGraph(): ParticleGraph {
  const life = 1.9;
  return particleFlowGraph('camp-fire-sparks', 'campfire', [
    node('emit', 'EmitPoint', { rate: 9, speed: 0.55, life, spread: 0.26, lateral: 0.7 }),
    node('integrate', 'IntegrateEuler'),
    node('turbulence', 'ForceTurbulence', { strength: 0.55, frequency: 1.3 }),
    node('rise', 'ForceConstant', { ax: 0.06, ay: 0.3, az: 0.04 }),
    node('kill', 'KillByAge', { maxAge: life }),
    node('life', FIRE_LIFE_NODE, { startSize: 0.085, endSize: 0.03 }),
    node('billboard', 'BillboardOutput'),
    node('out', 'ParticleOutput'),
  ]);
}

function smokeGraph(): ParticleGraph {
  const life = 7.5;
  return particleFlowGraph('camp-fire-smoke', 'campfire', [
    node('emit', 'EmitPoint', { rate: 5, speed: 0.48, life, spread: 0.16, lateral: 0.35 }),
    node('integrate', 'IntegrateEuler'),
    node('drag', 'ForceDrag', { drag: 0.05 }),
    node('turbulence', 'ForceTurbulence', { strength: 0.05, frequency: 0.2 }),
    // Same heading as the grass wind.
    node('drift', 'ForceConstant', { ax: 0.041, ay: 0.03, az: 0.028, gustAmp: 0.5, gustFreq: 0.4 }),
    node('kill', 'KillByAge', { maxAge: life }),
    node('life', FIRE_LIFE_NODE, { startSize: 0.34, endSize: 1.35 }),
    node('billboard', 'BillboardOutput'),
    node('out', 'ParticleOutput'),
  ]);
}
