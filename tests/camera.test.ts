import {
  OrbitalCameraController,
  type ProjectLoadParams,
} from '@naanouff/w3dts-core';
import { describe, expect, it } from 'vitest';
import { bakeValley, sampleValleyHeight } from '../src/mocup/blockout/valleyHeight';
import { setValleyCameraOrbitLocked } from '../src/mocup/scene/valleyCamera';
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
