import type { Engine } from '@naanouff/w3dts-core';
import type { mat4 } from 'gl-matrix';
import { cameraMotionBetween, depthOfFieldParams, depthOfFieldStrength } from '../cameraLens';
import { lensValleyPasses } from '../renderGraph';
import { cameraViewProjection } from './valleyPick';

/** Où regardait la caméra à l’image d’avant : c’est de là que se lit son mouvement. */
export type ValleyLens = { before: mat4 | null };

export function createValleyLens(): ValleyLens {
  return { before: null };
}

/** Règle les deux flous de la caméra, et éteint ceux qui ne montreraient rien. */
export function syncValleyLens(
  engine: Engine | null,
  lens: ValleyLens,
  view: { distance: number; deltaTime: number; depthOfField: boolean; motionBlur: boolean }
): void {
  if (!engine) return;
  const depthOfField = view.depthOfField && depthOfFieldStrength(view.distance) > 0;
  if (depthOfField) {
    const params = depthOfFieldParams(view.distance);
    engine.setPassUniform('04g_DepthBlur', 'lens', params);
    engine.setPassUniform('04h_DepthBlurApply', 'lens', params);
  }
  const now = cameraViewProjection(engine);
  const motion = view.motionBlur && now ? cameraMotionBetween(lens.before, now, view.deltaTime) : null;
  lens.before = now;
  if (motion) {
    engine.setPassUniform('05b_MotionBlur', 'reprojection', motion.reprojection);
    engine.setPassUniform('05b_MotionBlur', 'shutter', motion.params);
  }
  for (const [name, active] of Object.entries(lensValleyPasses({ depthOfField, motion: motion !== null }))) {
    engine.togglePass(name, active);
    engine.toggleGamePass(name, active);
  }
}
