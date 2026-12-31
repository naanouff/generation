import { Debug, OrbitalCameraController, type Engine } from '@naanouff/w3dts-core';
import { buildCameraFrustumLineSegments, frustumSegmentsToLineList } from '@naanouff/w3dts-editor';
import { mat4, vec3, vec4 } from 'gl-matrix';
import { evaluateCamera, type CameraPose } from '../evaluate';
import type { CameraKey, Vec3 } from '../sequence';

/** Le studio filme de tout près comme de très loin : les bornes du jeu ne s’appliquent pas. */
const STUDIO_DISTANCE = { min: 0.2, max: 2000 };
/** Ce qu’elle voit au plus loin, en mètres : les cimes d’un décor sont à quatre cents mètres. */
const STUDIO_SIGHT = 900;
const PATH_COLOR = vec4.fromValues(1, 0.62, 0.2, 1);
const FRUSTUM_COLOR = vec4.fromValues(1, 0.85, 0.35, 1);
const KEY_COLOR = vec4.fromValues(1, 0.35, 0.2, 1);
const FOCUS_COLOR = vec4.fromValues(0.4, 1, 0.55, 1);
const PATH_SAMPLES = 48;
const FRUSTUM_DEPTH = 2.5;

type OrbitState = { targetFocusPoint: vec3; syncCurrentToTarget?: () => void };

function orbitOf(engine: Engine): OrbitalCameraController | null {
  const controller = engine.cameraControllerManager.getActiveController();
  return controller instanceof OrbitalCameraController ? controller : null;
}

export function freeStudioCamera(engine: Engine): void {
  const controller = orbitOf(engine);
  if (!controller) return;
  controller.minDistance = STUDIO_DISTANCE.min;
  controller.maxDistance = STUDIO_DISTANCE.max;
  controller.setFarFloor(STUDIO_SIGHT);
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

/** En vue libre : la trajectoire de la caméra du plan, ses clés, et ce qu’elle voit à la tête de lecture. */
export function drawShotGuides(keys: readonly CameraKey[], duration: number, pose: CameraPose | null, aspect: number): void {
  if (keys.length === 0) return;
  const path: number[] = [];
  let previous: Vec3 | null = null;
  for (let sample = 0; sample <= PATH_SAMPLES; sample += 1) {
    const eye = evaluateCamera(keys, (sample / PATH_SAMPLES) * duration)!.eye;
    if (previous) path.push(...previous, ...eye);
    previous = eye;
  }
  if (path.length > 0) Debug.drawLineList(path, PATH_COLOR);
  for (const key of keys) Debug.drawLineList(cross(key.eye, 0.25), KEY_COLOR);
  if (!pose) return;
  const world = mat4.targetTo(mat4.create(), vec3.fromValues(...pose.eye), vec3.fromValues(...pose.target), [0, 1, 0]);
  const segments = buildCameraFrustumLineSegments(world, {
    projectionMode: 'perspective',
    fovYRad: (pose.fov * Math.PI) / 180,
    aspect,
    near: 0.05,
    far: FRUSTUM_DEPTH,
    orthographicHalfHeight: 1,
  });
  Debug.drawLineList(frustumSegmentsToLineList(segments), FRUSTUM_COLOR);
  drawFocusPlane(world, pose, aspect);
}

/** Le plan net de l’objectif : ce qu’il coupe est au point. */
function drawFocusPlane(world: mat4, { fov, focus }: CameraPose, aspect: number): void {
  const y = Math.tan((fov * Math.PI) / 360) * focus;
  const corner = (sx: number, sy: number): number[] => [
    ...vec3.transformMat4(vec3.create(), [sx * y * aspect, sy * y, -focus], world),
  ];
  const corners = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
  Debug.drawLineList(corners.flatMap((from, index) => [...from, ...corners[(index + 1) % 4]!]), FOCUS_COLOR);
}

function cross([x, y, z]: Vec3, size: number): number[] {
  return [x - size, y, z, x + size, y, z, x, y - size, z, x, y + size, z, x, y, z - size, x, y, z + size];
}
