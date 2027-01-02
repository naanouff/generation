import { mat4, vec4 } from 'gl-matrix';
import { CAMERA } from './camera';

/** Vue de près : ce qui est loin du point visé se floute. Au-delà, on gère le camp et tout reste net. */
const CLOSE_VIEW = { full: 6, none: 13 } as const;
/** Rayon du plus grand flou, en part de la hauteur de l’image. */
const BLUR_RADIUS = 0.013;
/** Part de la distance qui reste nette devant et derrière le point visé. */
const SHARP_SHARE = 0.2;
/** Un flou plus léger ne se voit pas : la passe s’éteint. */
const LEAST_BLUR = 0.03;

/** Temps de pose, en secondes : la même traînée à 30 et à 120 images par seconde. */
const EXPOSURE = 1 / 60;
/** Longueur de la plus grande traînée, en part de la hauteur de l’image. */
const LONGEST_TRAIL = 0.03;
/** Sous cette part de l’écran, soit moins d’un pixel, rien ne bouge. */
const LEAST_SHIFT = 0.0006;
/** Au-delà, la caméra a sauté d’un endroit à l’autre : ce n’est pas un mouvement. */
const JUMP = 0.6;

/** Force du flou de profondeur, de 0 à 1, selon le recul de la caméra. */
export function depthOfFieldStrength(distance: number): number {
  const share = Math.min(1, Math.max(0, (CLOSE_VIEW.none - distance) / (CLOSE_VIEW.none - CLOSE_VIEW.full)));
  const strength = share * share * (3 - 2 * share);
  return strength < LEAST_BLUR ? 0 : strength;
}

/** Point net, part nette autour, rayon du flou : ce que lisent les passes du flou de profondeur. */
export function depthOfFieldParams(distance: number): [number, number, number, number] {
  return [Math.max(distance, CAMERA.minDistance / 2), SHARP_SHARE, BLUR_RADIUS * depthOfFieldStrength(distance), 0];
}

export type CameraMotion = {
  /** D’un point de l’image à sa place dans l’image d’avant. */
  reprojection: number[];
  /** Part du mouvement gardée, puis plus grande traînée. */
  params: [number, number, number, number];
};

/** Le mouvement de la caméra entre deux images, ou rien si elle est immobile ou si elle a sauté. */
export function cameraMotionBetween(before: mat4 | null, now: mat4, seconds: number): CameraMotion | null {
  if (!before || seconds <= 0) return null;
  const inverse = mat4.invert(mat4.create(), now);
  if (!inverse) return null;
  const reprojection = mat4.multiply(mat4.create(), before, inverse);
  const shift = largestShift(reprojection, now);
  if (shift < LEAST_SHIFT || shift > JUMP) return null;
  return { reprojection: Array.from(reprojection), params: [Math.min(1, EXPOSURE / seconds), LONGEST_TRAIL, 0, 0] };
}

/** Le plus grand déplacement, en part de l’écran, de points proches et lointains répartis dans l’image. */
function largestShift(reprojection: mat4, viewProjection: mat4): number {
  let largest = 0;
  for (const distance of [CAMERA.minDistance, CAMERA.maxDistance]) {
    const depth = depthAt(viewProjection, distance);
    for (const x of [-0.8, 0, 0.8]) {
      for (const y of [-0.8, 0, 0.8]) {
        const point = vec4.transformMat4(vec4.create(), [x, y, depth, 1], reprojection);
        if (point[3] <= 0) continue;
        largest = Math.max(largest, Math.hypot(point[0] / point[3] - x, point[1] / point[3] - y) / 2);
      }
    }
  }
  return largest;
}

/** La profondeur écrite à l’image pour un point à cette distance, lue sur le rayon central. */
function depthAt(viewProjection: mat4, distance: number): number {
  const inverse = mat4.invert(mat4.create(), viewProjection)!;
  const near = unproject(inverse, 0);
  const far = unproject(inverse, 1);
  const length = Math.hypot(far[0] - near[0], far[1] - near[1], far[2] - near[2]);
  const share = Math.min(1, distance / length);
  const world: [number, number, number, number] = [
    near[0] + (far[0] - near[0]) * share,
    near[1] + (far[1] - near[1]) * share,
    near[2] + (far[2] - near[2]) * share,
    1,
  ];
  const clip = vec4.transformMat4(vec4.create(), world, viewProjection);
  return clip[2] / clip[3];
}

function unproject(inverse: mat4, depth: number): [number, number, number] {
  const point = vec4.transformMat4(vec4.create(), [0, 0, depth, 1], inverse);
  return [point[0] / point[3], point[1] / point[3], point[2] / point[3]];
}
