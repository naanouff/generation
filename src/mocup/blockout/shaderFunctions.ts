import type { Engine } from '@naanouff/w3dts-core';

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
  camp_fire_functions: ['camp_flame_look', 'camp_spark_look', 'camp_smoke_look'],
  weather_fall_functions: ['weather_fall_look', 'weather_splash_look'],
  valley_heat_functions: ['valley_heat_albedo', 'valley_heat_glow'],
  season_functions: ['season_foliage_look', 'season_snow_look'],
};

export async function registerValleyShaderFunctions(engine: Engine): Promise<void> {
  for (const [name, functions] of Object.entries(VALLEY_SHADER_FUNCTIONS)) {
    await engine.pipelineManager.registerShaderFunctions({
      name,
      url: `/shaders/shared/${name}.wgsl`,
      functions: [...functions],
    });
  }
}
