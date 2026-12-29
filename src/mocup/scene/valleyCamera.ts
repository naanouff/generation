import {
  OrbitalCameraController,
  type Engine,
  type ProjectLoadParams,
} from '@naanouff/w3dts-core';
import { vec3 } from 'gl-matrix';
import {
  CAMERA,
  cameraPresetPose,
  clampOrbitDistance,
  clampPolar,
  orbitEyePosition,
  type CameraPreset,
} from '../camera';
import type { GrassLodHandle } from '../blockout/grassField';

export function configureValleyCamera(
  cameraParams: ProjectLoadParams | null,
  preset: CameraPreset
): void {
  const controller = cameraParams?.cameraControllerManager.getActiveController();
  if (!(controller instanceof OrbitalCameraController)) return;

  const pose = cameraPresetPose(preset);
  controller.minDistance = CAMERA.minDistance;
  controller.maxDistance = CAMERA.maxDistance;
  controller.leftMouseMode = 'rotate';
  controller.setFovDegrees(54);
  controller.setTarget(vec3.fromValues(pose.focus[0], pose.focus[1], pose.focus[2]));
  const polar = clampPolar(pose.polar);
  const distance = clampOrbitDistance(pose.distance);
  controller.setOrbitAngles(pose.azimuth, polar, true);
  const eye = orbitEyePosition(pose.focus, distance, pose.azimuth, polar);
  controller.setPosition(vec3.fromValues(eye[0], eye[1], eye[2]));
}

export function clampValleyCamera(cameraParams: ProjectLoadParams | null): void {
  const controller = cameraParams?.cameraControllerManager.getActiveController();
  if (!(controller instanceof OrbitalCameraController)) return;
  const polar = clampPolar(controller.polar);
  if (polar !== controller.polar) {
    controller.setOrbitAngles(controller.azimuth, polar, true);
  }
  controller.minDistance = CAMERA.minDistance;
  controller.maxDistance = CAMERA.maxDistance;
}

export function setValleyCameraOrbitLocked(
  cameraParams: ProjectLoadParams | null,
  locked: boolean
): void {
  const controller = cameraParams?.cameraControllerManager.getActiveController();
  if (!(controller instanceof OrbitalCameraController)) return;
  controller.leftMouseMode = locked ? null : 'rotate';
}

export function syncValleyGrassLod(engine: Engine | null, grassLod: GrassLodHandle | null): void {
  const camera = engine?.getEditorCamera();
  if (!camera || !grassLod) return;
  const dx = camera.transform.position[0] - CAMERA.focus[0];
  const dy = camera.transform.position[1] - CAMERA.focus[1];
  const dz = camera.transform.position[2] - CAMERA.focus[2];
  grassLod.syncLod(Math.hypot(dx, dy, dz));
}
