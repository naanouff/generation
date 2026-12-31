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
  clearPolar,
  groundedFocus,
  moveAlongGround,
  orbitEyePosition,
  type CameraPreset,
} from '../camera';
import type { GrassLodHandle } from '../blockout/grassField';
import { sampleValleyHeight, type ValleyHeightfield } from '../blockout/valleyHeight';
import { VALLEY } from '../../game/model/valley';
import { isTyping } from '../../typing';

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

/** Ce que la caméra vise et ce qu’elle montre : le moteur rejoint sa cible en douceur, il ne publie que l’angle. */
type OrbitState = {
  targetFocusPoint: vec3;
  currentFocusPoint: vec3;
  targetRadius: number;
  currentRadius: number;
  targetAzimuth: number;
  targetPolar: number;
  currentPolar: number;
};

/** Les touches tenues : avancer, aller de côté, tourner, de -1 à 1, ou revenir au camp. */
export type CameraKeys = { ahead: number; side: number; turn: number; home: boolean };

const STILL: CameraKeys = { ahead: 0, side: 0, turn: 0, home: false };
/** Part de la distance de vue parcourue en une seconde : on va plus vite de loin. */
const KEY_PACE = 0.9;
const KEY_TURN = 1.5;
/** Assez près pour reconnaître un ouvrage. */
const LOOK_DISTANCE = 16;
/** Le bord de la vallée ne se vise pas : on y verrait le vide. */
const FOCUS_REACH = VALLEY.size / 2 - 8;

/** Où la caméra visait à l’image d’avant : c’est de là que se lit le geste du joueur. */
export type CameraGuide = { focus: vec3 | null; radius: number };

export function createCameraGuide(): CameraGuide {
  return { focus: null, radius: 0 };
}

/** Repose la caméra sur le terrain après le geste du joueur, que le moteur a appliqué dans le vide. */
export function guideValleyCamera(
  cameraParams: ProjectLoadParams | null,
  guide: CameraGuide,
  field: ValleyHeightfield,
  input: { deltaTime: number; zooming: boolean; keys?: CameraKeys }
): void {
  const controller = cameraParams?.cameraControllerManager.getActiveController();
  if (!(controller instanceof OrbitalCameraController)) return;
  controller.minDistance = CAMERA.minDistance;
  controller.maxDistance = CAMERA.maxDistance;
  const orbit = controller as unknown as OrbitState;
  const height = (x: number, z: number): number => sampleValleyHeight(field, x, z);
  const { ahead, side, turn, home } = input.keys ?? STILL;

  const from = guide.focus ?? vec3.clone(orbit.targetFocusPoint);
  const moved = vec3.subtract(vec3.create(), orbit.targetFocusPoint, from) as [number, number, number];
  // En butée, un cran de molette de plus ne doit pas faire dériver la vue.
  const stuck = input.zooming && orbit.targetRadius === guide.radius;
  const step = stuck ? { x: 0, z: 0 } : moveAlongGround(moved, controller.azimuth, clampPolar(controller.polar));
  const pace = (KEY_PACE * orbit.targetRadius * input.deltaTime) / Math.max(1, Math.hypot(ahead, side));
  const [sin, cos] = [Math.sin(controller.azimuth), Math.cos(controller.azimuth)];
  const x = home ? CAMERA.focus[0] : from[0] + step.x + (side * cos - ahead * sin) * pace;
  const z = home ? CAMERA.focus[2] : from[2] + step.z - (side * sin + ahead * cos) * pace;

  const focus = groundedFocus(x, z, orbit.targetRadius, height, FOCUS_REACH);
  vec3.copy(orbit.targetFocusPoint, focus);
  orbit.targetAzimuth += turn * KEY_TURN * input.deltaTime;
  orbit.targetPolar = clearPolar(focus, orbit.targetRadius, orbit.targetAzimuth, orbit.targetPolar, height);
  orbit.currentPolar = Math.min(
    orbit.currentPolar,
    clearPolar(orbit.currentFocusPoint as [number, number, number], orbit.currentRadius, controller.azimuth, CAMERA.maxPolar, height)
  );
  guide.focus = vec3.clone(orbit.targetFocusPoint);
  guide.radius = orbit.targetRadius;
}

/** Pose le regard sur un point de la vallée ; le moteur l’y mène en douceur. */
export function aimValleyCamera(
  cameraParams: ProjectLoadParams | null,
  guide: CameraGuide,
  place: { x: number; z: number }
): void {
  const controller = cameraParams?.cameraControllerManager.getActiveController();
  if (!(controller instanceof OrbitalCameraController)) return;
  const orbit = controller as unknown as OrbitState;
  orbit.targetRadius = Math.min(orbit.targetRadius, LOOK_DISTANCE);
  vec3.set(orbit.targetFocusPoint, place.x, orbit.targetFocusPoint[1]!, place.z);
  guide.focus = vec3.clone(orbit.targetFocusPoint);
}

/** Le recul montré à l’écran, qui rejoint en douceur celui que le joueur a demandé. */
export function shownCameraDistance(cameraParams: ProjectLoadParams | null): number {
  const controller = cameraParams?.cameraControllerManager.getActiveController();
  if (!(controller instanceof OrbitalCameraController)) return CAMERA.defaultDistance;
  return (controller as unknown as OrbitState).currentRadius;
}

const KEY_MOVES: Record<string, Partial<CameraKeys>> = {
  KeyW: { ahead: 1 },
  ArrowUp: { ahead: 1 },
  KeyS: { ahead: -1 },
  ArrowDown: { ahead: -1 },
  KeyD: { side: 1 },
  ArrowRight: { side: 1 },
  KeyA: { side: -1 },
  ArrowLeft: { side: -1 },
  KeyQ: { turn: -1 },
  KeyE: { turn: 1 },
  Home: { home: true },
};

/** Les touches se lisent par leur place sur le clavier : ZQSD en azerty, WASD en qwerty. */
export function cameraKeysOf(held: ReadonlySet<string>): CameraKeys {
  const keys = { ...STILL };
  for (const code of held) {
    const move = KEY_MOVES[code];
    if (!move) continue;
    keys.ahead += move.ahead ?? 0;
    keys.side += move.side ?? 0;
    keys.turn += move.turn ?? 0;
    keys.home ||= move.home ?? false;
  }
  const one = (value: number): number => Math.max(-1, Math.min(1, value));
  return { ahead: one(keys.ahead), side: one(keys.side), turn: one(keys.turn), home: keys.home };
}

export function bindCameraKeys(target: Window): () => CameraKeys {
  const held = new Set<string>();
  target.addEventListener('keydown', (event) => {
    if (isTyping(event) || event.ctrlKey || event.metaKey || event.altKey) return;
    if (!(event.code in KEY_MOVES)) return;
    held.add(event.code);
    // Les flèches feraient défiler les panneaux.
    event.preventDefault();
  });
  target.addEventListener('keyup', (event) => held.delete(event.code));
  target.addEventListener('blur', () => held.clear());
  return () => cameraKeysOf(held);
}

export function setValleyCameraOrbitLocked(
  cameraParams: ProjectLoadParams | null,
  locked: boolean
): void {
  const controller = cameraParams?.cameraControllerManager.getActiveController();
  if (!(controller instanceof OrbitalCameraController)) return;
  controller.leftMouseMode = locked ? null : 'rotate';
}

export function syncValleyGrassLod(engine: Engine | null, grassLod: GrassLodHandle | null, guide: CameraGuide): void {
  const camera = engine?.getEditorCamera();
  if (!camera || !grassLod) return;
  grassLod.syncLod(vec3.distance(camera.transform.position, guide.focus ?? CAMERA.focus));
}
