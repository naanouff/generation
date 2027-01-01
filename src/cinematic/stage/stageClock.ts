import type { Engine } from '@naanouff/w3dts-core';

/** Ce que le moteur ne publie pas de sa boucle, mais qu’il faut tenir pour la mener à la main. */
type Loop = { lastTime: number; runFrame: (now: number) => void };

/** Presque rien : de quoi redessiner la même image sans que la pluie avance. */
const STILL = 1e-4;
/** Au-delà, en millisecondes, le moteur ne répondra plus. */
const PATIENCE = 20_000;

/** Mène le moteur image par image, à son heure et non à celle de l’écran : la pluie et les cheveux avancent d’autant qu’on le dit. */
export class StageClock {
  private now: number;
  private readonly loop: Loop;
  private readonly size: { width: number; height: number };

  constructor(
    private readonly engine: Engine,
    private readonly onDrawn: (listener: () => void) => () => void,
    size: { width: number; height: number }
  ) {
    this.loop = engine as unknown as Loop;
    this.now = this.loop.lastTime;
    // La boucle d’origine s’éteint d’elle-même : l’image qu’elle avait demandée n’en demande pas d’autre.
    Object.defineProperty(engine, 'runFrame', { value: () => undefined, configurable: true });
    const { width, height } = engine.webGPUContext.canvas;
    this.size = { width, height };
    this.resize(size);
  }

  /** Dessine une image, `seconds` après la précédente. `take` la reçoit tant que le canvas peut se copier. */
  public async draw(seconds: number, take?: () => void): Promise<void> {
    await this.drawOnce(seconds, take);
    while (this.engine.pipelineManager.hasPendingCompilations()) {
      await new Promise((resolve) => setTimeout(resolve, 10));
      await this.drawOnce(STILL, take);
    }
  }

  /** Rend le moteur à l’écran. */
  public release(): void {
    this.resize(this.size);
    Reflect.deleteProperty(this.engine, 'runFrame');
    this.loop.lastTime = performance.now();
    this.loop.runFrame(this.loop.lastTime);
  }

  private drawOnce(seconds: number, take?: () => void): Promise<void> {
    return new Promise((resolve, reject) => {
      const late = setTimeout(() => {
        leave();
        reject(new Error('Le moteur n’a pas rendu son image.'));
      }, PATIENCE);
      const leave = this.onDrawn(() => {
        leave();
        clearTimeout(late);
        try {
          take?.();
          resolve();
        } catch (error) {
          reject(error as Error);
        }
      });
      this.loop.lastTime = this.now;
      this.now += seconds * 1000;
      const { runFrame } = Object.getPrototypeOf(this.engine) as Loop;
      runFrame.call(this.engine, this.now);
    });
  }

  private resize({ width, height }: { width: number; height: number }): void {
    const camera = this.engine.getEditorCamera();
    if (camera) camera.component.aspect = width / height;
    this.engine.webGPUContext.resize(width, height, (w, h) => this.engine.renderGraph.resize(w, h));
  }
}
