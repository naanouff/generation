import {
  DirectionalLightComponent,
  NameComponent,
  PointLightComponent,
  SkyEnvironmentComponent,
  TransformComponent,
  type Engine,
  type ProjectLoadParams,
  type RasterPassConfig,
  type ResourceManager,
  type SkyEnvironmentGradientStop,
  type World,
} from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';
import {
  setFoliageGale,
  setFoliageWind,
  setValleyWaterCaustics,
  setValleyWaterRain,
  setValleyWaterSky,
  setValleyWeather,
} from '../blockout/materials';
import type { RainPuddleHandle } from '../blockout/rainPuddles';
import { attachEntityToScene } from '../blockout/spawn';
import { sampleValleyHeight, type ValleyHeightfield } from '../blockout/valleyHeight';
import type { WeatherPrecipHandle } from '../blockout/weatherPrecip';
import {
  applySkyClockMode,
  createSkyClock,
  fireFlicker,
  lightingForHour,
  setSkyClockHour,
  setSkyClockPaused,
  sunRotationForHour,
  tickSkyClock,
  timeOfDayFromHour,
  type LightMode,
  type SkyClock,
  type TimeOfDay,
} from '../lighting';
import type { MockupSettings } from '../mockupSettings';
import {
  applyValleyShadowCascades,
  HBAO_PARAMS_OFF,
  HBAO_PARAMS_ON,
  optionalValleyPasses,
} from '../renderGraph';
import { rampStops, skyGradientFor } from '../sky';
import { blendWeatherLook, weatherLook, type WeatherLook, type WeatherMode } from '../weather';

const FIRE_LIGHT_LIFT = 0.48;
/** Durée d’un changement de temps, en secondes à vitesse normale. */
const WEATHER_TURN_SECONDS = 7;
/** Pas de calcul le long du regard : le brouillard est trop léger pour en montrer davantage. */
const FOG_STEPS = 12;

export type ValleyEnvironment = {
  clock: SkyClock;
  gameOwnsClock: boolean;
  engine: Engine | null;
  resourceManager: ResourceManager | null;
  world: World | null;
  sunLight: DirectionalLightComponent | null;
  sunEntity: number | null;
  fireLight: PointLightComponent | null;
  fireEntity: number | null;
  fireLit: boolean;
  /** Âge du feu en secondes, pour son scintillement. */
  fireSeconds: number;
  weatherPrecip: WeatherPrecipHandle | null;
  rainPuddles: RainPuddleHandle | null;
  settings: MockupSettings;
  /** Le temps montré, en route vers celui des réglages. */
  weather: { shown: WeatherLook; from: WeatherLook; share: number };
};

export function createValleyEnvironment(settings: MockupSettings): ValleyEnvironment {
  return {
    clock: clockFromSettings(settings),
    gameOwnsClock: false,
    engine: null,
    resourceManager: null,
    world: null,
    sunLight: null,
    sunEntity: null,
    fireLight: null,
    fireEntity: null,
    fireLit: false,
    fireSeconds: 0,
    weatherPrecip: null,
    rainPuddles: null,
    settings,
    weather: settledWeather(settings.weather),
  };
}

function settledWeather(mode: WeatherMode): ValleyEnvironment['weather'] {
  const look = weatherLook(mode);
  return { shown: look, from: look, share: 1 };
}

export function spawnValleyLights(
  env: ValleyEnvironment,
  params: ProjectLoadParams
): void {
  env.world = params.world;
  spawnSun(env, params);
  spawnFireLight(env, params);
}

export function tickValleyEnvironment(env: ValleyEnvironment, deltaTime: number, pace = 1, paused = false): void {
  turnWeather(env, deltaTime * pace);
  if (!env.gameOwnsClock) env.clock = tickSkyClock(env.clock, deltaTime);
  if (!paused) env.rainPuddles?.update(deltaTime * pace);
  env.fireSeconds += deltaTime;
  if (env.fireLight && env.fireLit) env.fireLight.intensity = fireIntensity(env);
}

/** Pose le temps des réglages d’un coup, sans transition : au chargement. */
export function settleValleyWeather(env: ValleyEnvironment): void {
  env.weather = settledWeather(env.settings.weather);
}

function turnWeather(env: ValleyEnvironment, seconds: number): void {
  const { weather } = env;
  if (weather.share >= 1 || seconds <= 0) return;
  weather.share = Math.min(1, weather.share + seconds / WEATHER_TURN_SECONDS);
  weather.shown = blendWeatherLook(weather.from, weatherLook(env.settings.weather), weather.share);
  applyValleyWeather(env);
}

export function applyValleyLighting(env: ValleyEnvironment): void {
  const lighting = lightingForHour(env.clock.hour);
  const look = env.weather.shown;
  if (env.sunLight) {
    env.sunLight.intensity = lighting.sunIntensity * look.sunScale;
    vec3.set(env.sunLight.color, lighting.sunColor[0], lighting.sunColor[1], lighting.sunColor[2]);
  }
  if (env.fireLight) {
    env.fireLight.intensity = env.fireLit ? fireIntensity(env) : 0;
    vec3.set(env.fireLight.color, lighting.fireColor[0], lighting.fireColor[1], lighting.fireColor[2]);
  }
}

function fireIntensity(env: ValleyEnvironment): number {
  return lightingForHour(env.clock.hour).fireIntensity * fireFlicker(env.fireSeconds);
}

export function followFireLight(
  env: ValleyEnvironment,
  field: ValleyHeightfield,
  fire: { x: number; z: number } | null
): void {
  const transform =
    env.fireEntity === null ? null : env.world?.getComponent(env.fireEntity, TransformComponent);
  if (fire && transform) {
    vec3.set(transform.position, fire.x, sampleValleyHeight(field, fire.x, fire.z) + FIRE_LIGHT_LIFT, fire.z);
    transform.updateLocalTransform();
  }
  if (env.fireLit === (fire !== null)) return;
  env.fireLit = fire !== null;
  applyValleyLighting(env);
}

/**
 * Ciel dont le moteur tire la lumière ambiante, distinct du ciel affiché. Il reste à midi : le ciel
 * de nuit n'éclaire presque pas et la vallée deviendrait illisible. Soleil, ciel et feu suivent l'heure.
 */
export const AMBIENT_SKY: { timeOfDay: number; sunBloom: number; gradientStops: SkyEnvironmentGradientStop[] } = {
  timeOfDay: 12,
  sunBloom: 0.3,
  gradientStops: [
    { offset: 0, color: [0.01, 0.01, 0.02] },
    { offset: 0.5, color: [0.42, 0.86, 1.42] },
    { offset: 1, color: [0.1, 0.56, 1.33] },
  ],
};

const VISIBLE_SUN_BLOOM = 1;

export function applyAmbientSky(world: World): void {
  for (const [, [sky]] of world.query<[SkyEnvironmentComponent]>([SkyEnvironmentComponent]).iter()) {
    Object.assign(sky, AMBIENT_SKY);
    return;
  }
  world.addComponent(world.createEntity(), new SkyEnvironmentComponent(AMBIENT_SKY));
}

/** Ce dont dépendent le soleil, le ciel et l’eau. Le feu, lui, scintille à chaque image. */
export function skyParts(env: ValleyEnvironment): readonly unknown[] {
  return [env.clock.hour, env.weather.shown, env.settings];
}

export function applyReadableSun(env: ValleyEnvironment): void {
  if (!env.engine || env.sunEntity === null) return;
  const transform = env.engine.ecsWorld.getComponent(env.sunEntity, TransformComponent);
  if (!transform) return;
  const sun = sunRotationForHour(env.clock.hour);
  quat.fromEuler(transform.rotation, sun.pitchDeg, sun.yawDeg, 0);
  transform.updateLocalTransform();
}

export function applyValleySkyHour(env: ValleyEnvironment, hour: number): void {
  if (!env.engine) return;
  const look = env.weather.shown;
  const gradient = skyGradientFor(hour, look.skyMute);
  if (env.resourceManager) {
    setValleyWaterSky(env.resourceManager, {
      hour,
      horizon: gradient[1]!.color,
      zenith: gradient[gradient.length - 1]!.color,
      clouds: look.clouds,
    });
  }
  env.engine.updatePass<RasterPassConfig>('03_Skybox', ({ skyboxParams }) => {
    if (!skyboxParams) return;
    skyboxParams.timeOfDay = hour;
    skyboxParams.sunBloom = VISIBLE_SUN_BLOOM;
    skyboxParams.gradientStops = rampStops(gradient);
    skyboxParams.clouds = { ...look.clouds };
  });
}

/** `fogLift` : de combien la nappe de brouillard monte, pour une caméra qui filme de haut. */
export function applyValleyWeather(env: ValleyEnvironment, fogLift = 0): void {
  const look = env.weather.shown;
  env.weatherPrecip?.setAmounts(look.rain, look.snowfall, look.gale);
  env.rainPuddles?.setWeather(look.precip);
  if (env.resourceManager) {
    setValleyWeather(env.resourceManager, look.wetness);
    setFoliageGale(env.resourceManager, look.gale);
    setValleyWaterCaustics(env.resourceManager, look.caustics);
    setValleyWaterRain(env.resourceManager, look.rain);
  }
  env.engine?.setPassUniform('04e_Fog', 'fogParams', [
    look.fogDensity,
    look.fogHeightFalloff,
    look.fogHeight + fogLift,
    look.fogScattering,
    FOG_STEPS,
  ]);
}

export function applyValleyRenderSettings(env: ValleyEnvironment): void {
  if (!env.engine) return;
  env.engine.renderer.shadowsEnabled = env.settings.shadows;
  if (env.sunLight) env.sunLight.shadowsEnabled = env.settings.shadows;
  env.engine.togglePass('01_Shadows', env.settings.shadows);
  env.engine.toggleGamePass('01_Shadows', env.settings.shadows);
  env.engine.setPassUniform('04b_HBAO', 'hbaoParams', [...(env.settings.hbao ? HBAO_PARAMS_ON : HBAO_PARAMS_OFF)]);
}

export function syncOptionalPasses(env: ValleyEnvironment, outline: boolean): void {
  if (!env.engine) return;
  const passes = optionalValleyPasses({ fog: env.weather.shown.fogDensity > 0, outline });
  for (const [name, active] of Object.entries(passes)) {
    env.engine.togglePass(name, active);
    env.engine.toggleGamePass(name, active);
  }
}

export function initializeValleyRenderer(engine: Engine): void {
  engine.renderer.iblIntensity = 0.38;
  engine.renderer.shadowsEnabled = true;
  engine.renderer.shadowFilter = 'hard';
  applyValleyShadowCascades(engine.renderer);
}

export function setValleyEnvironmentWeather(env: ValleyEnvironment, weather: WeatherMode): void {
  env.settings = { ...env.settings, weather };
  env.weather = { shown: env.weather.shown, from: env.weather.shown, share: 0 };
}

export function setValleyLightMode(env: ValleyEnvironment, mode: LightMode): void {
  env.clock = applySkyClockMode(env.clock, mode);
  env.settings = {
    ...env.settings,
    lightMode: env.clock.mode,
    cyclePaused: env.clock.paused,
    skyHour: env.clock.hour,
  };
}

export function setValleySkyHour(env: ValleyEnvironment, hour: number): void {
  env.clock = setSkyClockHour(env.clock, hour);
  env.settings = {
    ...env.settings,
    lightMode: env.clock.mode,
    cyclePaused: env.clock.paused,
    skyHour: env.clock.hour,
  };
}

export function setValleyCyclePaused(env: ValleyEnvironment, paused: boolean): void {
  env.clock = setSkyClockPaused(env.clock, paused);
  env.settings = { ...env.settings, cyclePaused: env.clock.paused };
}

export function valleyTimeOfDay(env: ValleyEnvironment): TimeOfDay {
  return timeOfDayFromHour(env.clock.hour);
}

export function applyFoliageWind(env: ValleyEnvironment, enabled: boolean): void {
  if (env.resourceManager) setFoliageWind(env.resourceManager, enabled);
}

export function clockFromSettings(settings: MockupSettings): SkyClock {
  if (settings.lightMode === 'day') return applySkyClockMode(createSkyClock(), 'day');
  if (settings.lightMode === 'night') return applySkyClockMode(createSkyClock(), 'night');
  return {
    mode: 'auto',
    paused: settings.cyclePaused,
    hour: settings.skyHour,
  };
}

function spawnSun(env: ValleyEnvironment, params: ProjectLoadParams): void {
  const entity = params.world.createEntity();
  const transform = new TransformComponent();
  const sun = sunRotationForHour(env.clock.hour);
  quat.fromEuler(transform.rotation, sun.pitchDeg, sun.yawDeg, 0);
  transform.updateLocalTransform();
  const light = new DirectionalLightComponent({
    intensity: lightingForHour(env.clock.hour).sunIntensity,
    shadowsEnabled: true,
  });
  params.world.addComponent(entity, transform);
  params.world.addComponent(entity, light);
  params.world.addComponent(entity, new NameComponent('Sun'));
  attachEntityToScene(params.scene, params.world, entity);
  env.sunLight = light;
  env.sunEntity = entity;
}

function spawnFireLight(env: ValleyEnvironment, params: ProjectLoadParams): void {
  const entity = params.world.createEntity();
  const transform = new TransformComponent();
  const light = new PointLightComponent({
    intensity: 0,
    range: 14,
    shadowsEnabled: false,
  });
  params.world.addComponent(entity, transform);
  params.world.addComponent(entity, light);
  params.world.addComponent(entity, new NameComponent('FireLight'));
  attachEntityToScene(params.scene, params.world, entity);
  env.fireLight = light;
  env.fireEntity = entity;
}
