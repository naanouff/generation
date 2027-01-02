import {
  Material,
  PrimitiveFactory,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import type { ParticleGraph } from '@naanouff/w3dts-particles';
import { vec3 } from 'gl-matrix';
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
/** Une tempête en porte davantage. */
export const WEATHER_STORM_COUNT = 36000;
/** La neige que le vent arrache au sol pendant une tempête. */
export const WEATHER_DRIFT_COUNT = 2600;
export const WEATHER_PRECIP_SPREAD = VALLEY_WORLD_SIZE / 2;
const AIR_HEIGHT = 16;
/** La neige d’une tempête vient de plus haut : une caméra en hauteur ne voit pas où elle commence. */
const STORM_AIR_HEIGHT = 34;
/** Le bas de la colonne passe sous le point le plus creux de la vallée. */
const AIR_FLOOR = -3;

registerPrecipitationNode();

export function weatherPrecipPlaying(amount: number, paused: boolean): boolean {
  return !paused && amount > 0;
}

export type WeatherPrecipHandle = {
  /** Densité de la pluie et de la neige, de 0 à 1 : les deux se croisent quand le temps change. `gale` les pousse en tempête. */
  setAmounts: (rain: number, snow: number, gale: number) => void;
  /** Déplace ce qui tombe : une cut scene se joue parfois loin de la vallée. */
  moveTo: (place: { x: number; y: number; z: number }) => void;
  setPaused: (paused: boolean) => void;
  /** Où la pluie éclabousse : suit les arbres, les rochers et les constructions. */
  followSurfaces: RainSplashHandle['follow'];
};

type FallKind = 'rain' | 'snow' | 'rainstorm' | 'snowstorm' | 'snowdrift';

const FALL_COUNT: Record<FallKind, number> = {
  rain: WEATHER_RAIN_COUNT,
  snow: WEATHER_SNOW_COUNT,
  rainstorm: WEATHER_STORM_COUNT,
  snowstorm: WEATHER_STORM_COUNT,
  snowdrift: WEATHER_DRIFT_COUNT,
};

/** Le bas de chaque chute, depuis le sol du lieu. */
function fallFloor(kind: FallKind): number {
  return kind === 'snowdrift' ? -0.2 : AIR_FLOOR;
}

export function weatherPrecipGraphs(): Record<FallKind, ParticleGraph> {
  return {
    rain: rainGraph(),
    snow: snowGraph(),
    rainstorm: rainstormGraph(),
    snowstorm: snowstormGraph(),
    snowdrift: snowdriftGraph(),
  };
}

/** Ce que chaque chute reçoit : la tempête prend la part que l’averse calme perd. */
export function fallShares(rain: number, snow: number, gale: number): Record<FallKind, number> {
  return { rain: rain * (1 - gale), snow: snow * (1 - gale), rainstorm: rain * gale, snowstorm: snow * gale, snowdrift: snow * gale };
}

export function spawnWeatherPrecip(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield,
  prepare: () => void,
  /** Où sont les éclaboussures : elles restent sur le sol de la vallée, la pluie suit la caméra des scènes. */
  valley: Scene = scene
): WeatherPrecipHandle {
  const ground = sampleValleyHeight(field, CAMP.fire.x, CAMP.fire.z);
  const mesh = PrimitiveFactory.createQuad();
  resourceManager.uploadMesh(mesh);
  const graphs = weatherPrecipGraphs();
  const splashes = spawnRainSplashes(valley, world, resourceManager, device, field);
  const falls = new Map<FallKind, Fall>();
  let place = { x: CAMP.fire.x, y: ground, z: CAMP.fire.z };
  let amounts: Record<FallKind, number> = fallShares(0, 0, 0);
  let paused = false;

  /** `prepare` n’est utile qu’aux tempêtes, nées après le chargement : le jeu ne paie pas pour celles qu’il ne montre pas. */
  const fallOf = (kind: FallKind): Fall => {
    const known = falls.get(kind);
    if (known) return known;
    const material = fallMaterial(resourceManager, kind);
    const spawned = spawnEmitter(scene, world, `Weather-${kind}`, mesh, material, graphs[kind], {
      ...place,
      y: place.y + fallFloor(kind),
      maxParticles: FALL_COUNT[kind],
    });
    const fall = { ...spawned, material, amount: 0 };
    falls.set(kind, fall);
    if (kind !== 'rain' && kind !== 'snow') prepare();
    return fall;
  };
  fallOf('rain');
  fallOf('snow');
  const apply = (): void => {
    for (const [kind, amount] of Object.entries(amounts) as [FallKind, number][]) {
      if (amount <= 0 && !falls.has(kind)) continue;
      const fall = fallOf(kind);
      fall.emitter.enabled = weatherPrecipPlaying(amount, paused);
      if (fall.amount === amount) continue;
      fall.amount = amount;
      fall.material.properties.set('amount', amount);
      resourceManager.updateMaterialUniforms(fall.material);
    }
    splashes.setAmount(paused ? 0 : amounts.rain + amounts.rainstorm);
  };

  return {
    setAmounts(rain, snow, gale) {
      amounts = fallShares(rain, snow, gale);
      apply();
    },
    moveTo(next) {
      place = next;
      for (const [kind, { node: fallNode }] of falls) {
        const transform = world.getComponent(fallNode.entityId, TransformComponent);
        if (!transform) continue;
        vec3.set(transform.position, place.x, place.y + fallFloor(kind), place.z);
        transform.updateLocalTransform();
      }
    },
    setPaused(next) {
      paused = next;
      apply();
    },
    followSurfaces: splashes.follow,
  };
}

type Fall = ReturnType<typeof spawnEmitter> & { material: Material; amount: number };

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
    slant: 0,
    slim: 1,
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
    slant: 0,
    slim: 1,
    opacity: 0.95,
  });
}

/** De longs traits couchés par le vent. */
function rainstormGraph(): ParticleGraph {
  return precipGraph('weather-rainstorm', {
    height: AIR_HEIGHT,
    spread: WEATHER_PRECIP_SPREAD,
    speed: 20,
    wind: 8,
    sway: 0,
    width: 0.42,
    length: 0.8,
    closest: 6,
    slant: 0.9,
    slim: 0.055,
    opacity: 0.7,
  });
}

/** Des flocons étirés, presque à l’horizontale. */
function snowstormGraph(): ParticleGraph {
  return precipGraph('weather-snowstorm', {
    height: STORM_AIR_HEIGHT,
    spread: WEATHER_PRECIP_SPREAD,
    speed: 4.5,
    wind: 95,
    sway: 0.5,
    width: 0.44,
    length: 0.16,
    closest: 60,
    slant: 0.6,
    slim: 0.8,
    opacity: 0.95,
  });
}

/** Des voiles de neige qui filent au ras du sol. */
function snowdriftGraph(): ParticleGraph {
  return precipGraph('weather-snowdrift', {
    height: 1.5,
    spread: WEATHER_PRECIP_SPREAD,
    speed: 0.4,
    wind: 38,
    sway: 0.3,
    width: 3.6,
    length: 0.5,
    closest: 1600,
    slant: 0.4,
    slim: 0.9,
    opacity: 0.4,
  });
}

function precipGraph(id: string, fall: PrecipitationFall): ParticleGraph {
  return particleFlowGraph(id, 'weather', [
    node('fall', PRECIPITATION_NODE, fall),
    node('out', 'ParticleOutput'),
  ]);
}
