import type { Engine } from '@naanouff/w3dts-core';

type FunctionLibrary = {
  registerModule: (name: string, url: string, functionNames: string[]) => Promise<void>;
};

export async function registerValleyWaterFunctions(engine: Engine): Promise<void> {
  const compiler = engine.pipelineManager.getShaderGraphCompiler() as unknown as {
    functionLibrary: FunctionLibrary;
  };

  await compiler.functionLibrary.registerModule(
    'valley_water_functions',
    '/shaders/shared/valley_water_functions.wgsl',
    ['valley_water_life', 'valley_water_reflection', 'valley_water_look', 'valley_water_opacity', 'valley_water_transmission', 'valley_water_normal', 'valley_water_roughness']
  );
}
