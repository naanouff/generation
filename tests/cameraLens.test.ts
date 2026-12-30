import { mat4 } from 'gl-matrix';
import { describe, expect, it } from 'vitest';
import { CAMERA } from '../src/mocup/camera';
import { cameraMotionBetween, depthOfFieldParams, depthOfFieldStrength } from '../src/mocup/cameraLens';

function viewFrom(x: number, z: number): mat4 {
  const view = mat4.lookAt(mat4.create(), [x, 6, z], [x, 1, 0], [0, 1, 0]);
  const projection = mat4.perspectiveZO(mat4.create(), 0.94, 16 / 9, 0.1, 300);
  return mat4.multiply(mat4.create(), projection, view);
}

describe('camera lens', () => {
  it('blurs the distance only in the close view', () => {
    expect(depthOfFieldStrength(CAMERA.minDistance)).toBe(1);
    expect(depthOfFieldStrength(9)).toBeGreaterThan(0);
    expect(depthOfFieldStrength(9)).toBeLessThan(1);
    expect(depthOfFieldStrength(CAMERA.defaultDistance)).toBe(0);
    expect(depthOfFieldStrength(CAMERA.maxDistance)).toBe(0);
  });

  it('keeps the point the camera looks at sharp', () => {
    expect(depthOfFieldParams(6)[0]).toBe(6);
    expect(depthOfFieldParams(CAMERA.defaultDistance)[2]).toBe(0);
  });

  it('shows no trail when the camera is still or has just started', () => {
    expect(cameraMotionBetween(null, viewFrom(0, 10), 1 / 60)).toBeNull();
    expect(cameraMotionBetween(viewFrom(0, 10), viewFrom(0, 10), 1 / 60)).toBeNull();
  });

  it('follows a moving camera back to the previous image', () => {
    const motion = cameraMotionBetween(viewFrom(0, 10), viewFrom(0.2, 10), 1 / 60);

    expect(motion?.reprojection).toHaveLength(16);
    expect(motion?.params[0]).toBeCloseTo(1);
  });

  it('keeps the same trail when images come slower', () => {
    const motion = cameraMotionBetween(viewFrom(0, 10), viewFrom(0.4, 10), 1 / 30);

    expect(motion?.params[0]).toBeCloseTo(0.5);
  });

  it('shows no trail when the view jumps to another place', () => {
    expect(cameraMotionBetween(viewFrom(0, 10), viewFrom(30, 10), 1 / 60)).toBeNull();
  });
});
