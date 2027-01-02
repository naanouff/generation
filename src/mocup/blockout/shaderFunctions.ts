import type { Engine } from '@naanouff/w3dts-core';
import { loadValleyShader } from './valleyShader';

/** Fonctions WGSL de la vallée, à la disposition des nœuds `CustomFunction` des graphes. */
export const VALLEY_SHADER_FUNCTIONS: Readonly<Record<string, readonly string[]>> = {
  valley_ground_functions: ['valley_ground_look', 'valley_ground_normal', 'valley_wear_uv'],
  valley_grass_trample: ['valley_grass_trample'],
  valley_water_functions: [
    'valley_water_life',
    'valley_water_reflection',
    'valley_water_look',
    'valley_water_opacity',
    'valley_water_transmission',
    'valley_water_normal',
    'valley_water_roughness',
  ],
  valley_puddle_functions: [
    'valley_puddle_depth',
    'valley_puddle_look',
    'valley_puddle_opacity',
    'valley_puddle_normal',
    'valley_puddle_roughness',
  ],
  camp_fire_functions: ['camp_flame_look', 'camp_spark_look', 'camp_smoke_look', 'storm_smoke_look'],
  weather_fall_functions: ['weather_fall_look', 'weather_splash_look'],
  valley_heat_functions: ['valley_heat_albedo', 'valley_heat_glow'],
  avatar_functions: ['avatar_look', 'avatar_roughness', 'avatar_glint'],
  cinematic_functions: ['torrent_look', 'torrent_normal', 'river_look', 'river_opacity', 'river_normal', 'river_shine', 'spray_look', 'dust_look', 'ember_look', 'set_ground_look', 'set_ground_normal', 'set_ground_haze'],
  impact_functions: ['impact_look'],
  season_functions: ['season_foliage_look', 'season_snow_look'],
  wind_functions: ['wind_gust', 'wind_tuft'],
};

/** Ceux qui lisent la rivière ou l’étendue de la vallée. Un matériau n’en prend qu’un : ils partagent leurs noms. */
export const VALLEY_SITE_MODULES = ['valley_ground_functions', 'valley_water_functions'];

export async function registerValleyShaderFunctions(engine: Engine): Promise<void> {
  await Promise.all(
    Object.entries(VALLEY_SHADER_FUNCTIONS).map(async ([name, functions]) => {
      const url = `/shaders/shared/${name}.wgsl`;
      const source = VALLEY_SITE_MODULES.includes(name) ? { code: await loadValleyShader(url) } : { url };
      await engine.pipelineManager.registerShaderFunctions({ name, ...source, functions: [...functions] });
    })
  );
}
