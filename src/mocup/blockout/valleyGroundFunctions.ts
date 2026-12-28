import type { Engine } from '@naanouff/w3dts-core';

type FunctionLibrary = {
  registerModule: (name: string, url: string, functionNames: string[]) => Promise<void>;
};

type GraphNodeDefinition = {
  dependencies?: string[];
};

type NodeLibrary = {
  get: (type: string) => GraphNodeDefinition | undefined;
};

export async function registerValleyGroundFunctions(engine: Engine): Promise<void> {
  const compiler = engine.pipelineManager.getShaderGraphCompiler() as unknown as {
    functionLibrary: FunctionLibrary;
    nodeLibrary?: NodeLibrary;
  };

  await compiler.functionLibrary.registerModule(
    'valley_ground_functions',
    '/shaders/shared/valley_ground_functions.wgsl',
    ['valley_ground_look', 'valley_ground_normal', 'valley_wear_uv']
  );
  await compiler.functionLibrary.registerModule(
    'valley_grass_trample',
    '/shaders/shared/valley_grass_trample.wgsl',
    ['valley_grass_trample']
  );

  // Vertex graphs only inline modules listed as node dependencies.
  const custom = compiler.nodeLibrary?.get('CustomFunction');
  if (!custom) return;
  const dependencies = custom.dependencies ?? [];
  if (!dependencies.includes('valley_grass_trample')) {
    custom.dependencies = [...dependencies, 'valley_grass_trample'];
  }
}
