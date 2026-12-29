import {
  Material,
  PrimitiveFactory,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import type { ParticleGraph } from '@naanouff/w3dts-particles';
import { CAMP } from '../layout';
import { createCampFireParticleMaterialOptions, particleLookGraph } from './campFire';
import {
  particleFlowGraph,
  particleNode as node,
  spawnParticleEmitter as spawnEmitter,
} from './particleEmitters';
import { PRECIPITATION_NODE, registerPrecipitationNode, type PrecipitationFall } from './precipitationNode';
import { spawnRainSplashes, type RainSplashHandle } from './rainSplashes';
import { VALLEY_WORLD_SIZE } from './valleyGraph';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export const WEATHER_RAIN_COUNT = 9000;
export const WEATHER_SNOW_COUNT = 9000;
export const WEATHER_PRECIP_SPREAD = VALLEY_WORLD_SIZE / 2;
const AIR_HEIGHT = 16;
/** Le bas de la colonne passe sous le point le plus creux de la vallée. */
const AIR_FLOOR = -3;

registerPrecipitationNode();

export function weatherPrecipPlaying(amount: number, paused: boolean): boolean {
  return !paused && amount > 0;
}

export type WeatherPrecipHandle = {
  /** Densité de la pluie et de la neige, de 0 à 1 : les deux se croisent quand le temps change. */
  setAmounts: (rain: number, snow: number) => void;
  setPaused: (paused: boolean) => void;
  /** Où la pluie éclabousse : suit les arbres, les rochers et les constructions. */
  followSurfaces: RainSplashHandle['follow'];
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
  device: GPUDevice,
  field: ValleyHeightfield
): WeatherPrecipHandle {
  const ground = sampleValleyHeight(field, CAMP.fire.x, CAMP.fire.z);
  const mesh = PrimitiveFactory.createQuad();
  resourceManager.uploadMesh(mesh);
  const materials = { rain: fallMaterial(resourceManager, 'Rain'), snow: fallMaterial(resourceManager, 'Snow') };
  const graphs = weatherPrecipGraphs();
  const { emitter: rain } = spawnEmitter(scene, world, 'WeatherRain', mesh, materials.rain, graphs.rain, {
    x: CAMP.fire.x,
    y: ground + AIR_FLOOR,
    z: CAMP.fire.z,
    maxParticles: WEATHER_RAIN_COUNT,
  });
  const { emitter: snow } = spawnEmitter(scene, world, 'WeatherSnow', mesh, materials.snow, graphs.snow, {
    x: CAMP.fire.x,
    y: ground + AIR_FLOOR,
    z: CAMP.fire.z,
    maxParticles: WEATHER_SNOW_COUNT,
  });
  rain.enabled = false;
  snow.enabled = false;
  const splashes = spawnRainSplashes(scene, world, resourceManager, device, field);
  const amounts = { rain: 0, snow: 0 };
  let paused = false;

  const apply = (): void => {
    rain.enabled = weatherPrecipPlaying(amounts.rain, paused);
    snow.enabled = weatherPrecipPlaying(amounts.snow, paused);
    splashes.setAmount(paused ? 0 : amounts.rain);
  };
  const thin = (kind: 'rain' | 'snow', amount: number): void => {
    if (amounts[kind] === amount) return;
    amounts[kind] = amount;
    materials[kind].properties.set('amount', amount);
    resourceManager.updateMaterialUniforms(materials[kind]);
  };

  return {
    setAmounts(rainShare, snowShare) {
      thin('rain', rainShare);
      thin('snow', snowShare);
      apply();
    },
    setPaused(next) {
      paused = next;
      apply();
    },
    followSurfaces: splashes.follow,
  };
}

function fallMaterial(resourceManager: ResourceManager, name: string): Material {
  const options = createCampFireParticleMaterialOptions(particleLookGraph('weather_fall_look', 0));
  const material = new Material({
    ...options,
    name: `Weather${name}Particle`,
    properties: { ...options.properties, amount: 0 },
  });
  resourceManager.uploadMaterial(material);
  return material;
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
