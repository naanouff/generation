import type { Rgb } from './palette';
import { PALETTE } from './palette';

export type TimeOfDay = 'day' | 'night';

export type SkyGradientStop = {
  offset: number;
  color: Rgb;
};

export type LightingState = {
  sunIntensity: number;
  sunColor: Rgb;
  ambientColor: Rgb;
  fireIntensity: number;
  fireColor: Rgb;
  skyHour: number;
  skyGradient: readonly SkyGradientStop[];
};

export type SunRotation = {
  pitchDeg: number;
  yawDeg: number;
};

const DAY_SKY: readonly SkyGradientStop[] = [
  { offset: 0, color: [0.42, 0.58, 0.7] },
  { offset: 0.5, color: PALETTE.sky },
  { offset: 1, color: [0.38, 0.64, 0.92] },
];

const NIGHT_SKY: readonly SkyGradientStop[] = [
  { offset: 0, color: [0.02, 0.03, 0.06] },
  { offset: 0.5, color: [0.07, 0.09, 0.18] },
  { offset: 1, color: [0.03, 0.04, 0.1] },
];

export function lightingFor(time: TimeOfDay): LightingState {
  if (time === 'day') {
    return {
      sunIntensity: 1.85,
      sunColor: [1, 0.96, 0.88],
      ambientColor: PALETTE.sky,
      fireIntensity: 1.4,
      fireColor: PALETTE.fire,
      skyHour: 11,
      skyGradient: DAY_SKY,
    };
  }

  return {
    sunIntensity: 0.18,
    sunColor: [0.35, 0.42, 0.7],
    ambientColor: [0.12, 0.16, 0.32],
    fireIntensity: 8.5,
    fireColor: PALETTE.fire,
    skyHour: 22,
    skyGradient: NIGHT_SKY,
  };
}

export function sunRotationFor(time: TimeOfDay): SunRotation {
  if (time === 'day') {
    return { pitchDeg: -48, yawDeg: 35 };
  }
  return { pitchDeg: -28, yawDeg: 210 };
}
