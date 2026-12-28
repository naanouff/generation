import {
  Material,
  PrimitiveFactory,
  type ResourceManager,
  type Scene,
  type ShaderGraph,
  type World,
} from '@naanouff/w3dts-core';
import { type ParticleGraph, type ParticleGraphNode } from '@naanouff/w3dts-particles';
import { CAMP } from '../layout';
import type { WeatherPrecip } from '../weather';
import { createCampFireParticleMaterialOptions } from './campFire';
import {
  particleFlowGraph,
  particleNode as node,
  spawnParticleEmitter as spawnEmitter,
} from './particleEmitters';
import { VALLEY_WORLD_SIZE } from './valleyGraph';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export const WEATHER_RAIN_COUNT = 900;
export const WEATHER_SNOW_COUNT = 560;
export const WEATHER_PRECIP_SPREAD = VALLEY_WORLD_SIZE / 2;
const WEATHER_PRECIP_DT = 1 / 60;

export function weatherPrecipEmitChance(rate: number, count: number): number {
  return (rate * WEATHER_PRECIP_DT) / Math.max(count, 1);
}

export function weatherPrecipPlaying(precip: WeatherPrecip, paused: boolean): boolean {
  return !paused && precip !== 'none';
}

function weatherPrecipRate(count: number): number {
  return count / WEATHER_PRECIP_DT;
}

export type WeatherPrecipHandle = {
  setPrecip: (precip: WeatherPrecip) => void;
  setPaused: (paused: boolean) => void;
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
  const { emitter: rain } = spawnEmitter(scene, world, 'WeatherRain', mesh, material, graphs.rain, {
    x: CAMP.fire.x,
    y: ground + 12,
    z: CAMP.fire.z,
    maxParticles: WEATHER_RAIN_COUNT,
  });
  const { emitter: snow } = spawnEmitter(scene, world, 'WeatherSnow', mesh, material, graphs.snow, {
    x: CAMP.fire.x,
    y: ground + 11,
    z: CAMP.fire.z,
    maxParticles: WEATHER_SNOW_COUNT,
  });
  rain.enabled = false;
  snow.enabled = false;
  let current: WeatherPrecip = 'none';
  let paused = false;

  const apply = (): void => {
    rain.enabled = weatherPrecipPlaying('rain', paused) && current === 'rain';
    snow.enabled = weatherPrecipPlaying('snow', paused) && current === 'snow';
  };

  return {
    setPrecip(precip) {
      current = precip;
      apply();
    },
    setPaused(next) {
      paused = next;
      apply();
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
  return particleFlowGraph(id, 'weather', nodes);
}
