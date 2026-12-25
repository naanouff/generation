import { EngineBuilder, GPUManager, type IModelLoaderService } from '@naanouff/w3dts-core';
import { Logger } from '@naanouff/w3dts-logger';
import { ValleyProject } from './mocup/ValleyProject';
import { WEBGPU_MISSING_MESSAGE, isWebGpuAvailable } from './webgpu';
import './style.css';

const emptyLoader: IModelLoaderService = {
  async load() {
    return null;
  },
};

async function boot(): Promise<void> {
  const canvas = document.querySelector<HTMLCanvasElement>('#viewport');
  const status = document.querySelector<HTMLElement>('#status');
  const toggle = document.querySelector<HTMLButtonElement>('#tod-toggle');
  if (!canvas || !status || !toggle) return;

  if (!isWebGpuAvailable()) {
    status.hidden = false;
    status.textContent = WEBGPU_MISSING_MESSAGE;
    canvas.hidden = true;
    toggle.hidden = true;
    return;
  }

  const logger = new Logger();
  await GPUManager.initialize(logger);
  const engine = await new EngineBuilder(canvas).setLogger(logger).withModelLoader(emptyLoader).build();
  const project = new ValleyProject();
  engine.director.register(project);
  await engine.start('ValleyProject');
  project.setTimeOfDay('day');
  document.body.dataset.tod = 'day';
  engine.setInputTarget(canvas);

  const syncToggle = (): void => {
    const time = project.getTimeOfDay();
    toggle.textContent = time === 'day' ? 'Nuit' : 'Jour';
    document.body.dataset.tod = time;
  };

  toggle.addEventListener('click', () => {
    const next = project.getTimeOfDay() === 'day' ? 'night' : 'day';
    project.setTimeOfDay(next);
    syncToggle();
  });

  const followCycle = (): void => {
    syncToggle();
    requestAnimationFrame(followCycle);
  };
  followCycle();
}

void boot().catch((error: unknown) => {
  const status = document.querySelector<HTMLElement>('#status');
  if (!status) return;
  status.hidden = false;
  status.textContent = error instanceof Error ? error.message : 'La maquette n’a pas pu démarrer.';
});
