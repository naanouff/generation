import {
  OrbitalCameraController,
  type ProjectLoadParams,
} from '@naanouff/w3dts-core';
import { vec3 } from 'gl-matrix';
import { describe, expect, it } from 'vitest';
import { VALLEY } from '../src/game/model/valley';
import { bakeValley, sampleValleyHeight } from '../src/mocup/blockout/valleyHeight';
import {
  cameraKeysOf,
  createCameraGuide,
  guideValleyCamera,
  setValleyCameraOrbitLocked,
  type CameraKeys,
} from '../src/mocup/scene/valleyCamera';
import {
  CAMERA,
  cameraPresetPose,
  clampOrbitDistance,
  clampPolar,
  isFirstPersonAllowed,
  orbitEyePosition,
} from '../src/mocup/camera';

describe('management camera', () => {
  it('clamps zoom between the whole valley and the shelters', () => {
    expect(clampOrbitDistance(CAMERA.minDistance - 4)).toBe(CAMERA.minDistance);
    expect(clampOrbitDistance(CAMERA.maxDistance + 10)).toBe(CAMERA.maxDistance);
    expect(clampOrbitDistance(18)).toBe(18);
  });

  it('keeps a limited 3/4 orbit and forbids first person', () => {
    expect(clampPolar(0)).toBe(CAMERA.minPolar);
    expect(clampPolar(Math.PI)).toBe(CAMERA.maxPolar);
    expect(CAMERA.defaultPolar).toBeGreaterThan(CAMERA.minPolar);
    expect(CAMERA.defaultPolar).toBeLessThan(CAMERA.maxPolar);
    expect(isFirstPersonAllowed()).toBe(false);
  });

  it('places the default eye above the camp at the management distance', () => {
    const eye = orbitEyePosition(
      CAMERA.focus,
      CAMERA.defaultDistance,
      CAMERA.defaultAzimuth,
      CAMERA.defaultPolar
    );

    expect(eye[1]).toBeGreaterThan(CAMERA.focus[1] + 8);
    expect(Math.hypot(eye[0] - CAMERA.focus[0], eye[2] - CAMERA.focus[2])).toBeGreaterThan(10);
  });

  it('opens a 3/4 management view with sky in frame rather than a top-down disk', () => {
    expect(CAMERA.defaultPolar).toBeGreaterThan(1.12);
    expect(CAMERA.minPolar).toBeGreaterThan(0.65);
    expect(CAMERA.maxPolar).toBeLessThan(1.4);
    expect(CAMERA.defaultPolar).toBeLessThan(CAMERA.maxPolar);
  });

  it('keeps the default eye above the terrain under the camera', () => {
    const eye = orbitEyePosition(
      CAMERA.focus,
      CAMERA.defaultDistance,
      CAMERA.defaultAzimuth,
      CAMERA.defaultPolar
    );
    const valley = bakeValley();

    expect(eye[1]).toBeGreaterThan(sampleValleyHeight(valley, eye[0], eye[2]) + 2);
  });

  it('keeps management and camp presets inside the orbit limits', () => {
    const management = cameraPresetPose('management');
    const camp = cameraPresetPose('camp');

    expect(management.distance).toBe(CAMERA.defaultDistance);
    expect(camp.distance).toBe(CAMERA.minDistance);
    expect(clampOrbitDistance(management.distance)).toBe(management.distance);
    expect(clampOrbitDistance(camp.distance)).toBe(camp.distance);
    expect(clampPolar(management.polar)).toBe(management.polar);
    expect(clampPolar(camp.polar)).toBe(camp.polar);
    expect(management.azimuth).toBe(CAMERA.defaultAzimuth);
    expect(camp.focus).toEqual(CAMERA.focus);
  });

  it('locks left-mouse camera orbit while rotating or moving a construction draft and restores it afterwards', () => {
    const orbital = Object.assign(
      Object.create(OrbitalCameraController.prototype) as OrbitalCameraController,
      { leftMouseMode: 'rotate' as const }
    );
    const params = {
      cameraControllerManager: {
        getActiveController: () => orbital,
      },
    } as unknown as ProjectLoadParams;

    setValleyCameraOrbitLocked(params, true);
    expect(orbital.leftMouseMode).toBeNull();

    setValleyCameraOrbitLocked(params, false);
    expect(orbital.leftMouseMode).toBe('rotate');
  });
});

const valley = bakeValley();

/** The engine's controller, held still: only what the guide reads and writes. */
function heldCamera(at: { focus?: [number, number, number]; radius?: number; azimuth?: number; polar?: number } = {}) {
  const { focus = [0, 5, 0], radius = 24, azimuth = 0, polar = 1.18 } = at;
  const orbit = Object.assign(Object.create(OrbitalCameraController.prototype) as object, {
    targetFocusPoint: vec3.fromValues(...focus),
    currentFocusPoint: vec3.fromValues(...focus),
    targetRadius: radius,
    currentRadius: radius,
    targetAzimuth: azimuth,
    currentAzimuth: azimuth,
    targetPolar: polar,
    currentPolar: polar,
  });
  const params = { cameraControllerManager: { getActiveController: () => orbit } } as unknown as ProjectLoadParams;
  const guide = createCameraGuide();
  const frame = (input: { zooming?: boolean; keys?: CameraKeys } = {}): void =>
    guideValleyCamera(params, guide, valley, { deltaTime: 0.1, zooming: false, ...input });
  /** The smoothing of the engine, run to its end. */
  const settle = (): void => {
    vec3.copy(orbit.currentFocusPoint, orbit.targetFocusPoint);
    orbit.currentRadius = orbit.targetRadius;
    orbit.currentAzimuth = orbit.targetAzimuth;
    orbit.currentPolar = orbit.targetPolar;
  };
  const eye = () => {
    const [x, y, z] = orbit.currentFocusPoint as [number, number, number];
    return orbitEyePosition([x, y, z], orbit.currentRadius, orbit.currentAzimuth, orbit.currentPolar);
  };
  frame();
  return { orbit, frame, settle, eye };
}

const KEYS: CameraKeys = { ahead: 0, side: 0, turn: 0, home: false };

describe('camera over the valley ground', () => {
  it('never goes under the map, however long one zooms towards the bottom of the screen', () => {
    for (let azimuth = 0; azimuth < Math.PI * 2; azimuth += Math.PI / 6) {
      const camera = heldCamera({ azimuth, polar: CAMERA.maxPolar });
      for (let notch = 0; notch < 60; notch += 1) {
        camera.orbit.targetRadius = Math.max(CAMERA.minDistance, camera.orbit.targetRadius * 0.9);
        camera.orbit.targetFocusPoint[1]! -= 1.2;
        camera.orbit.targetPolar += 0.1;
        camera.frame({ zooming: true });
        camera.settle();
        const [x, y, z] = camera.eye();
        expect(y).toBeGreaterThan(sampleValleyHeight(valley, x, z) + 1);
      }
      const [x, y, z] = camera.orbit.targetFocusPoint as [number, number, number];
      expect(y).toBeCloseTo(sampleValleyHeight(valley, x, z) + CAMERA.minLift, 5);
    }
  });

  it('stays where it is when the wheel turns past the closest view', () => {
    const camera = heldCamera({ radius: CAMERA.minDistance });
    const before = [...camera.orbit.targetFocusPoint];
    camera.orbit.targetFocusPoint[0]! += 0.4;
    camera.frame({ zooming: true });
    expect([...camera.orbit.targetFocusPoint]).toEqual(before);
  });

  it('slides along the ground when dragged up the screen', () => {
    const camera = heldCamera();
    const polar = 1.18;
    vec3.add(camera.orbit.targetFocusPoint, camera.orbit.targetFocusPoint, [0, Math.sin(polar), -Math.cos(polar)]);
    camera.frame();
    expect(camera.orbit.targetFocusPoint[0]).toBeCloseTo(0, 5);
    expect(camera.orbit.targetFocusPoint[2]).toBeCloseTo(-1 / Math.cos(polar), 4);
  });

  it('keeps the valley in view: the aim stops before the edge', () => {
    const camera = heldCamera();
    for (let step = 0; step < 40; step += 1) camera.frame({ keys: { ...KEYS, ahead: 1 } });
    const [x, , z] = camera.orbit.targetFocusPoint;
    expect(z).toBeLessThan(-15);
    expect(Math.hypot(x!, z!)).toBeLessThan(VALLEY.size / 2);

    camera.orbit.targetRadius = CAMERA.maxDistance;
    camera.frame({ zooming: true });
    expect(camera.orbit.targetFocusPoint[2]).toBeGreaterThan(-VALLEY.size / 6);
  });

  it('moves with the keys as one looks, and comes back to the camp', () => {
    const camera = heldCamera({ azimuth: Math.PI / 2 });
    camera.frame({ keys: { ...KEYS, ahead: 1 } });
    expect(camera.orbit.targetFocusPoint[0]).toBeLessThan(-1);
    expect(camera.orbit.targetFocusPoint[2]).toBeCloseTo(0, 5);
    camera.frame({ keys: { ...KEYS, home: true } });
    expect([...camera.orbit.targetFocusPoint]).toEqual([0, expect.closeTo(5, 1), 0]);
  });

  it('reads the keys by their place, and lets opposite keys cancel out', () => {
    expect(cameraKeysOf(new Set(['KeyW', 'ArrowUp', 'KeyA']))).toEqual({ ahead: 1, side: -1, turn: 0, home: false });
    expect(cameraKeysOf(new Set(['KeyA', 'KeyD', 'KeyE', 'KeyM']))).toEqual({ ahead: 0, side: 0, turn: 1, home: false });
  });
});
