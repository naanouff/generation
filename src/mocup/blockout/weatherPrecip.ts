import {
  Material,
  PrimitiveFactory,
  SceneNode,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type ShaderGraph,
  type World,
} from '@naanouff/w3dts-core';
import {
  ParticleEmitterComponent,
  type ParticleGraph,
  type ParticleGraphLink,
  type ParticleGraphNode,
} from '@naanouff/w3dts-particles';
import { vec3 } from 'gl-matrix';
import { CAMP } from '../layout';
import type { WeatherPrecip } from '../weather';
import { createCampFireParticleMaterialOptions } from './campFire';
import { VALLEY_WORLD_SIZE } from './valleyGraph';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export const WEATHER_RAIN_COUNT = 900;
export const WEATHER_SNOW_COUNT = 560;
export const WEATHER_PRECIP_SPREAD = VALLEY_WORLD_SIZE / 2;
const WEATHER_PRECIP_DT = 1 / 60;

export function weatherPrecipEmitChance(rate: number, count: number): number {
  return (rate * WEATHER_PRECIP_DT) / Math.max(count, 1);
}

function weatherPrecipRate(count: number): number {
  return count / WEATHER_PRECIP_DT;
}

export type WeatherPrecipHandle = {
  setPrecip: (precip: WeatherPrecip) => void;
};

export function weatherPrecipGraphs(): { rain: ParticleGraph; snow: ParticleGraph } {
  return {
    rain: rainGraph(),
    snow: snowGraph(),
  };
}

export function spawnWeatherPrecip(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  graph: ShaderGraph,
  field: ValleyHeightfield
): WeatherPrecipHandle {
  const ground = sampleValleyHeight(field, CAMP.fire.x, CAMP.fire.z);
  const mesh = PrimitiveFactory.createQuad();
  resourceManager.uploadMesh(mesh);
  const material = new Material({
    ...createCampFireParticleMaterialOptions(graph),
    name: 'WeatherPrecipParticle',
  });
  resourceManager.uploadMaterial(material);
  const graphs = weatherPrecipGraphs();
  const rain = spawnEmitter(scene, world, 'WeatherRain', mesh, material, graphs.rain, {
    x: CAMP.fire.x,
    y: ground + 12,
    z: CAMP.fire.z,
    maxParticles: WEATHER_RAIN_COUNT,
  });
  const snow = spawnEmitter(scene, world, 'WeatherSnow', mesh, material, graphs.snow, {
    x: CAMP.fire.x,
    y: ground + 11,
    z: CAMP.fire.z,
    maxParticles: WEATHER_SNOW_COUNT,
  });
  rain.enabled = false;
  snow.enabled = false;

  return {
    setPrecip(precip) {
      rain.enabled = precip === 'rain';
      snow.enabled = precip === 'snow';
    },
  };
}

function rainGraph(): ParticleGraph {
  const life = 1.9;
  return precipGraph('weather-rain', [
    node('emit', 'EmitPoint', {
      rate: weatherPrecipRate(WEATHER_RAIN_COUNT),
      speed: -7.4,
      life,
      spread: WEATHER_PRECIP_SPREAD,
      lateral: 0.01,
      colorR: 0.7,
      colorG: 0.82,
      colorB: 0.95,
      colorA: 0.72,
    }),
    node('integrate', 'IntegrateEuler'),
    node('gravity', 'ForceGravity', { gravity: -4.5 }),
    node('kill', 'KillByAge', { maxAge: life }),
    node('size', 'SizeOverLife', { startSize: 0.16, shrink: 0.08 }),
    node('billboard', 'BillboardOutput', { flutter: 0.01 }),
    node('out', 'ParticleOutput'),
  ]);
}

function snowGraph(): ParticleGraph {
  const life = 4.4;
  return precipGraph('weather-snow', [
    node('emit', 'EmitPoint', {
      rate: weatherPrecipRate(WEATHER_SNOW_COUNT),
      speed: -0.85,
      life,
      spread: WEATHER_PRECIP_SPREAD,
      lateral: 0.02,
      colorR: 0.94,
      colorG: 0.96,
      colorB: 0.99,
      colorA: 0.86,
    }),
    node('integrate', 'IntegrateEuler'),
    node('gravity', 'ForceGravity', { gravity: -0.55 }),
    node('turbulence', 'ForceTurbulence', { strength: 0.22, frequency: 0.18 }),
    node('kill', 'KillByAge', { maxAge: life }),
    node('size', 'SizeOverLife', { startSize: 0.18, shrink: 0.06 }),
    node('billboard', 'BillboardOutput', { flutter: 0.05 }),
    node('out', 'ParticleOutput'),
  ]);
}

function precipGraph(id: string, nodes: ParticleGraphNode[]): ParticleGraph {
  return {
    version: 1,
    id,
    name: id,
    nodes,
    links: flowLinks(nodes),
    metadata: { kind: 'weather', simMode: 'stateful' },
  };
}

function node(
  id: string,
  type: string,
  properties?: Record<string, number>
): ParticleGraphNode {
  return properties ? { id, type, properties } : { id, type };
}

function flowLinks(nodes: ParticleGraphNode[]): ParticleGraphLink[] {
  const links: ParticleGraphLink[] = [];
  for (let index = 1; index < nodes.length; index += 1) {
    const from = nodes[index - 1];
    const to = nodes[index];
    if (!from || !to) continue;
    links.push({
      fromNodeId: from.id,
      fromSocketId: 'flow',
      toNodeId: to.id,
      toSocketId: 'flow',
    });
  }
  return links;
}

function spawnEmitter(
  scene: Scene,
  world: World,
  name: string,
  mesh: ReturnType<typeof PrimitiveFactory.createQuad>,
  material: Material,
  graph: ParticleGraph,
  pose: { x: number; y: number; z: number; maxParticles: number }
): ParticleEmitterComponent {
  const sceneNode = new SceneNode(name, world);
  scene.add(sceneNode);
  const transform = world.getComponent(sceneNode.entityId, TransformComponent);
  if (transform) {
    vec3.set(transform.position, pose.x, pose.y, pose.z);
    transform.updateLocalTransform();
  }

  const emitter = new ParticleEmitterComponent({
    graph,
    maxParticles: pose.maxParticles,
    palette: 'ember',
  });
  emitter.mesh = mesh;
  emitter.material = material;
  emitter.castShadow = false;
  world.addComponent(sceneNode.entityId, emitter);
  return emitter;
}
