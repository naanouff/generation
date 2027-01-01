import { OrbitalCameraController, type Engine } from '@naanouff/w3dts-core';
import { describe, expect, it } from 'vitest';
import { applyShotCamera, freeShotCamera, readFreeCamera } from '../../src/cinematic/stage/shotCamera';

/** Le strict nécessaire du contrôleur du moteur : sa place, sa cible, son champ et ses bornes. */
function fakeEngine(): Engine {
  const position = [30, 12, 0];
  let fov = 40;
  const controller = Object.assign(Object.create(OrbitalCameraController.prototype) as OrbitalCameraController, {
    targetFocusPoint: [1, 2, 3],
    minDistance: 8,
    maxDistance: 60,
    setFarFloor: () => undefined,
    setTarget: (to: ArrayLike<number>) => void Object.assign(controller, { targetFocusPoint: [...Array.from(to)] }),
    setPosition: (to: ArrayLike<number>) => void position.splice(0, 3, ...Array.from(to)),
    setFovDegrees: (next: number) => void (fov = next),
    getFovDegrees: () => fov,
    syncCurrentToTarget: () => undefined,
  });
  return {
    cameraControllerManager: { getActiveController: () => controller },
    getEditorCamera: () => ({ transform: { position } }),
  } as unknown as Engine;
}

describe('shot camera', () => {
  it('gives the player back the view they had, whatever shot was cut short', () => {
    const engine = fakeEngine();
    const before = readFreeCamera(engine);
    const release = freeShotCamera(engine);
    applyShotCamera(engine, { eye: [0, 1, 2], target: [0, 1, 0], fov: 75, focus: 2 });
    expect(readFreeCamera(engine)).not.toEqual(before);
    release();
    expect(readFreeCamera(engine)).toEqual(before);
  });
});
