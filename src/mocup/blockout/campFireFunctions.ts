import type { Engine } from '@naanouff/w3dts-core';

type FunctionLibrary = {
  registerModule: (name: string, url: string, functionNames: string[]) => Promise<void>;
};

export async function registerCampFireFunctions(engine: Engine): Promise<void> {
  const { functionLibrary } = engine.pipelineManager.getShaderGraphCompiler() as unknown as {
    functionLibrary: FunctionLibrary;
  };

  await functionLibrary.registerModule(
    'camp_fire_functions',
    '/shaders/shared/camp_fire_functions.wgsl',
    ['camp_flame_look', 'camp_spark_look', 'camp_smoke_look']
  );
  await functionLibrary.registerModule(
    'weather_fall_functions',
    '/shaders/shared/weather_fall_functions.wgsl',
    ['weather_fall_look', 'weather_splash_look']
  );
  await functionLibrary.registerModule(
    'valley_heat_functions',
    '/shaders/shared/valley_heat_functions.wgsl',
    ['valley_heat_albedo', 'valley_heat_glow']
  );
}
