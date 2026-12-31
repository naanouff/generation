import { EngineBuilder, GPUManager, type IModelLoaderService } from '@naanouff/w3dts-core';
import { Logger } from '@naanouff/w3dts-logger';
import { createParticleSystem } from '@naanouff/w3dts-particles';
import { CinematicProject } from '../cinematic/stage/CinematicProject';
import { prefetchCampModels } from '../mocup/blockout/modelPrefetch';
import { WEBGPU_MISSING_MESSAGE, isWebGpuAvailable } from '../webgpu';

const emptyLoader: IModelLoaderService = {
  async load() {
    return null;
  },
};

/** Démarre le moteur sur le canvas du studio, comme le jeu, mais sans partie ni HUD. */
export async function bootStage(canvas: HTMLCanvasElement, onProgress: (share: number) => void): Promise<CinematicProject> {
  if (!isWebGpuAvailable()) throw new Error(WEBGPU_MISSING_MESSAGE);
  const modelsReady = prefetchCampModels(onProgress);
  modelsReady.catch(() => undefined);
  const logger = new Logger();
  await GPUManager.initialize(logger);
  const engine = await new EngineBuilder(canvas)
    .setLogger(logger)
    .withModelLoader(emptyLoader)
    .addPreComputeSystemFactory((context) => createParticleSystem({ device: context.device }))
    .build();
  const project = new CinematicProject();
  engine.director.register(project);
  await modelsReady;
  await engine.start('ValleyProject');
  engine.setInputTarget(canvas);
  return project;
}
