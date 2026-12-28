import type { Engine } from '@naanouff/w3dts-core';

type FunctionLibrary = {
  registerModule: (name: string, url: string, functionNames: string[]) => Promise<void>;
};

export async function registerValleyPuddleFunctions(engine: Engine): Promise<void> {
  const compiler = engine.pipelineManager.getShaderGraphCompiler() as unknown as {
    functionLibrary: FunctionLibrary;
  };

  await compiler.functionLibrary.registerModule(
    'valley_puddle_functions',
    '/shaders/shared/valley_puddle_functions.wgsl',
    ['valley_puddle_depth', 'valley_puddle_look', 'valley_puddle_opacity', 'valley_puddle_normal', 'valley_puddle_roughness']
  );
}
