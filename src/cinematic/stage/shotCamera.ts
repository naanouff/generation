import { OrbitalCameraController, type Engine } from '@naanouff/w3dts-core';
import { vec3 } from 'gl-matrix';
import type { CameraPose } from '../evaluate';

/** Le studio filme de tout près comme de très loin : les bornes du jeu ne s’appliquent pas. */
const STUDIO_DISTANCE = { min: 0.2, max: 2000 };
/** Ce qu’elle voit au plus loin, en mètres : les cimes d’un décor sont à quatre cents mètres. */
const STUDIO_SIGHT = 900;

type OrbitState = { targetFocusPoint: vec3; syncCurrentToTarget?: () => void };

function orbitOf(engine: Engine): OrbitalCameraController | null {
  const controller = engine.cameraControllerManager.getActiveController();
  return controller instanceof OrbitalCameraController ? controller : null;
}

/** Lève les bornes du jeu le temps d’une cut scene. Rend de quoi les remettre, avec la vue d’avant. */
export function freeShotCamera(engine: Engine): () => void {
  const controller = orbitOf(engine);
  if (!controller) return () => undefined;
  const { minDistance, maxDistance } = controller;
  const before = readFreeCamera(engine);
  Object.assign(controller, { minDistance: STUDIO_DISTANCE.min, maxDistance: STUDIO_DISTANCE.max });
  controller.setFarFloor(STUDIO_SIGHT);
  return () => {
    Object.assign(controller, { minDistance, maxDistance });
    controller.setFarFloor(0);
    if (before) applyShotCamera(engine, { ...before, focus: 0 });
  };
}

export function freeStudioCamera(engine: Engine): void {
  const controller = orbitOf(engine);
  if (!controller) return;
  freeShotCamera(engine);
  controller.leftMouseMode = 'rotate';
}

/** Pose la caméra du plan sans lissage : l’image montre la clé, pas un rattrapage. */
export function applyShotCamera(engine: Engine, pose: CameraPose): void {
  const controller = orbitOf(engine);
  if (!controller) return;
  controller.setTarget(vec3.fromValues(...pose.target));
  controller.setPosition(vec3.fromValues(...pose.eye));
  controller.setFovDegrees(pose.fov);
  (controller as unknown as OrbitState).syncCurrentToTarget?.();
}

/** Ce que montre la vue libre : de quoi en faire une clé. */
export function readFreeCamera(engine: Engine): Omit<CameraPose, 'focus'> | null {
  const controller = orbitOf(engine);
  const camera = engine.getEditorCamera();
  if (!controller || !camera) return null;
  const target = (controller as unknown as OrbitState).targetFocusPoint;
  const eye = camera.transform.position;
  return {
    eye: [eye[0]!, eye[1]!, eye[2]!],
    target: [target[0]!, target[1]!, target[2]!],
    fov: controller.getFovDegrees(),
  };
}
