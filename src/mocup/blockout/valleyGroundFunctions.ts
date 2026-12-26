import type { Engine } from '@naanouff/w3dts-core';

type FunctionLibrary = {
  registerModule: (name: string, url: string, functionNames: string[]) => Promise<void>;
};

export async function registerValleyGroundFunctions(engine: Engine): Promise<void> {
  const compiler = engine.pipelineManager.getShaderGraphCompiler() as unknown as {
    functionLibrary: FunctionLibrary;
  };

  await compiler.functionLibrary.registerModule(
    'valley_ground_functions',
    '/shaders/shared/valley_ground_functions.wgsl',
    ['valley_ground_look', 'valley_ground_normal']
  );
}
