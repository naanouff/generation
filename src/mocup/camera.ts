export const CAMERA = {
  minDistance: 8,
  maxDistance: 42,
  defaultDistance: 24,
  minPolar: 0.72,
  maxPolar: 1.34,
  defaultPolar: 1.18,
  defaultAzimuth: 0.95,
  focus: [0, 5.0, 0] as const,
} as const;

export type CameraPreset = 'management' | 'camp';

export type CameraPose = {
  distance: number;
  azimuth: number;
  polar: number;
  focus: readonly [number, number, number];
};

export function cameraPresetPose(preset: CameraPreset): CameraPose {
  return {
    distance: preset === 'camp' ? CAMERA.minDistance : CAMERA.defaultDistance,
    azimuth: CAMERA.defaultAzimuth,
    polar: CAMERA.defaultPolar,
    focus: CAMERA.focus,
  };
}

export function clampOrbitDistance(distance: number): number {
  return Math.min(CAMERA.maxDistance, Math.max(CAMERA.minDistance, distance));
}

export function clampPolar(polar: number): number {
  return Math.min(CAMERA.maxPolar, Math.max(CAMERA.minPolar, polar));
}

export function isFirstPersonAllowed(): boolean {
  return false;
}

export function orbitEyePosition(
  focus: readonly [number, number, number],
  distance: number,
  azimuth: number,
  polar: number
): [number, number, number] {
  const radius = clampOrbitDistance(distance);
  const clampedPolar = clampPolar(polar);
  const sinPolar = Math.sin(clampedPolar);
  return [
    focus[0] + radius * sinPolar * Math.sin(azimuth),
    focus[1] + radius * Math.cos(clampedPolar),
    focus[2] + radius * sinPolar * Math.cos(azimuth),
  ];
}
