import type { Engine } from '@naanouff/w3dts-core';
import { describe, expect, it, vi } from 'vitest';
import { StageClock } from '../../src/cinematic/stage/stageClock';

/** Un moteur qui note le temps de chaque image. */
function fakeStage(pending = 0) {
  const listeners = new Set<() => void>();
  const steps: number[] = [];
  const canvas = { width: 800, height: 450 };
  const camera = { component: { aspect: 0 } };
  let compiling = pending;
  class FakeEngine {
    public lastTime = 5000;
    public renderGraph = { resize: vi.fn() };
    public pipelineManager = { hasPendingCompilations: () => compiling-- > 0 };
    public webGPUContext = {
      canvas,
      resize: (width: number, height: number, then: (w: number, h: number) => void) => {
        Object.assign(canvas, { width, height });
        then(width, height);
      },
    };
    public getEditorCamera = () => camera;
    public runFrame(now: number): void {
      steps.push((now - this.lastTime) / 1000);
      this.lastTime = now;
      for (const listener of [...listeners]) listener();
    }
  }
  const engine = new FakeEngine();
  const onDrawn = (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  return { engine, canvas, camera, steps, listeners, hold: () => new StageClock(engine as unknown as Engine, onDrawn, { width: 3840, height: 2160 }) };
}

describe('stage clock', () => {
  it('moves the engine by the time it is told, whatever the screen asks', async () => {
    const { engine, canvas, camera, steps, hold } = fakeStage();
    const clock = hold();
    expect(canvas).toEqual({ width: 3840, height: 2160 });
    expect(camera.component.aspect).toBeCloseTo(16 / 9);
    const take = vi.fn();
    await clock.draw(1 / 60, take);
    engine.runFrame(99_999);
    await clock.draw(1 / 60, take);
    expect(steps).toHaveLength(2);
    for (const step of steps) expect(step).toBeCloseTo(1 / 60, 9);
    expect(take).toHaveBeenCalledTimes(2);
  });

  it('draws the picture again, hardly moving on, while a shader is compiling', async () => {
    const { steps, hold } = fakeStage(1);
    await hold().draw(1 / 60);
    expect(steps).toHaveLength(2);
    expect(steps[1]).toBeLessThan(0.001);
  });

  it('gives the engine back to the screen, at its size', async () => {
    const { engine, canvas, steps, listeners, hold } = fakeStage();
    const clock = hold();
    await clock.draw(1 / 60);
    clock.release();
    expect(canvas).toEqual({ width: 800, height: 450 });
    expect(steps[1]).toBe(0);
    expect(listeners.size).toBe(0);
    expect(Object.hasOwn(engine, 'runFrame')).toBe(false);
  });
});
