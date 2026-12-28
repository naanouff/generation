import {
  Material,
  PrimitiveFactory,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import type { ParticleGraph } from '@naanouff/w3dts-particles';
import { CAMP } from '../layout';
import type { WeatherPrecip } from '../weather';
import { createCampFireParticleMaterialOptions, particleLookGraph } from './campFire';
import {
  particleFlowGraph,
  particleNode as node,
  spawnParticleEmitter as spawnEmitter,
} from './particleEmitters';
import { PRECIPITATION_NODE, registerPrecipitationNode, type PrecipitationFall } from './precipitationNode';
import { VALLEY_WORLD_SIZE } from './valleyGraph';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export const WEATHER_RAIN_COUNT = 9000;
export const WEATHER_SNOW_COUNT = 9000;
export const WEATHER_PRECIP_SPREAD = VALLEY_WORLD_SIZE / 2;
const AIR_HEIGHT = 16;
/** Le bas de la colonne passe sous le point le plus creux de la vallée. */
const AIR_FLOOR = -3;

registerPrecipitationNode();

export function weatherPrecipPlaying(precip: WeatherPrecip, paused: boolean): boolean {
  return !paused && precip !== 'none';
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
  field: ValleyHeightfield
): WeatherPrecipHandle {
  const ground = sampleValleyHeight(field, CAMP.fire.x, CAMP.fire.z);
  const mesh = PrimitiveFactory.createQuad();
  resourceManager.uploadMesh(mesh);
  const material = new Material({
    ...createCampFireParticleMaterialOptions(particleLookGraph('weather_fall_look')),
    name: 'WeatherPrecipParticle',
  });
  resourceManager.uploadMaterial(material);
  const graphs = weatherPrecipGraphs();
  const { emitter: rain } = spawnEmitter(scene, world, 'WeatherRain', mesh, material, graphs.rain, {
    x: CAMP.fire.x,
    y: ground + AIR_FLOOR,
    z: CAMP.fire.z,
    maxParticles: WEATHER_RAIN_COUNT,
  });
  const { emitter: snow } = spawnEmitter(scene, world, 'WeatherSnow', mesh, material, graphs.snow, {
    x: CAMP.fire.x,
    y: ground + AIR_FLOOR,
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
  return precipGraph('weather-rain', {
    height: AIR_HEIGHT,
    spread: WEATHER_PRECIP_SPREAD,
    speed: 13,
    wind: 0.9,
    sway: 0,
    width: 0.02,
    length: 0.6,
    closest: 6,
    opacity: 0.55,
  });
}

function snowGraph(): ParticleGraph {
  return precipGraph('weather-snow', {
    height: AIR_HEIGHT,
    spread: WEATHER_PRECIP_SPREAD,
    speed: 1.5,
    wind: 2.5,
    sway: 0.35,
    width: 0.11,
    length: 0.11,
    closest: 34,
    opacity: 0.95,
  });
}

function precipGraph(id: string, fall: PrecipitationFall): ParticleGraph {
  return particleFlowGraph(id, 'weather', [
    node('fall', PRECIPITATION_NODE, fall),
    node('out', 'ParticleOutput'),
  ]);
}
