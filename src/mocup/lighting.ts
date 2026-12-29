import type { Rgb } from './palette';
import { PALETTE } from './palette';

export type TimeOfDay = 'day' | 'night';

export type LightMode = 'auto' | 'day' | 'night';

export type SkyClock = {
  mode: LightMode;
  paused: boolean;
  hour: number;
};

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

export const SKY_CYCLE_SECONDS = 480;

export const DAY_HOUR = 11;
export const NIGHT_HOUR = 22;

export function lightingFor(time: TimeOfDay): LightingState {
  if (time === 'day') {
    return {
      sunIntensity: 1.85,
      sunColor: [1, 0.96, 0.88],
      ambientColor: PALETTE.sky,
      fireIntensity: 1.4,
      fireColor: PALETTE.fire,
      skyHour: DAY_HOUR,
      skyGradient: DAY_SKY,
    };
  }

  return {
    sunIntensity: 0.18,
    sunColor: [0.35, 0.42, 0.7],
    ambientColor: [0.12, 0.16, 0.32],
    fireIntensity: 8.5,
    fireColor: PALETTE.fire,
    skyHour: NIGHT_HOUR,
    skyGradient: NIGHT_SKY,
  };
}

export function sunRotationFor(time: TimeOfDay): SunRotation {
  if (time === 'day') {
    return { pitchDeg: -48, yawDeg: 35 };
  }
  return { pitchDeg: -28, yawDeg: 210 };
}

export function wrapSkyHour(hour: number): number {
  return ((hour % 24) + 24) % 24;
}

export function advanceSkyHour(hour: number, deltaSeconds: number): number {
  return wrapSkyHour(hour + deltaSeconds * (24 / SKY_CYCLE_SECONDS));
}

export function timeOfDayFromHour(hour: number): TimeOfDay {
  const wrapped = wrapSkyHour(hour);
  return wrapped >= 6 && wrapped < 18 ? 'day' : 'night';
}

/** Éclat du feu autour de 1 : trois ondes sans rythme commun, jamais plus d’un dixième d’écart. */
export function fireFlicker(seconds: number): number {
  return 1 + 0.045 * Math.sin(seconds * 3.1) + 0.035 * Math.sin(seconds * 7.7 + 1.3) + 0.02 * Math.sin(seconds * 17.3 + 0.6);
}

export function lightingForHour(hour: number): LightingState {
  const wrapped = wrapSkyHour(hour);
  if (wrapped === DAY_HOUR) return lightingFor('day');
  if (wrapped === NIGHT_HOUR) return lightingFor('night');

  const day = lightingFor('day');
  const night = lightingFor('night');
  const dayWeight = dayWeightForHour(wrapped);
  return {
    sunIntensity: mix(night.sunIntensity, day.sunIntensity, dayWeight),
    sunColor: mixRgb(night.sunColor, day.sunColor, dayWeight),
    ambientColor: mixRgb(night.ambientColor, day.ambientColor, dayWeight),
    fireIntensity: mix(night.fireIntensity, day.fireIntensity, dayWeight),
    fireColor: mixRgb(night.fireColor, day.fireColor, dayWeight),
    skyHour: wrapped,
    skyGradient: mixGradient(night.skyGradient, day.skyGradient, dayWeight),
  };
}

export function sunRotationForHour(hour: number): SunRotation {
  const wrapped = wrapSkyHour(hour);
  if (wrapped === DAY_HOUR) return sunRotationFor('day');
  if (wrapped === NIGHT_HOUR) return sunRotationFor('night');

  const dayWeight = dayWeightForHour(wrapped);
  const pitchDeg = mix(-28, -48, dayWeight);
  const yawDeg = wrapYaw(35 + (wrapped - DAY_HOUR) * 15);
  return { pitchDeg, yawDeg };
}

export function dayAmountForHour(hour: number): number {
  return dayWeightForHour(wrapSkyHour(hour));
}

function dayWeightForHour(hour: number): number {
  if (hour >= 8 && hour <= 16) return 1;
  if (hour <= 5 || hour >= 20) return 0;
  if (hour < 8) return (hour - 5) / 3;
  return (20 - hour) / 4;
}

function mix(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

function mixRgb(from: Rgb, to: Rgb, t: number): Rgb {
  return [mix(from[0], to[0], t), mix(from[1], to[1], t), mix(from[2], to[2], t)];
}

function mixGradient(
  from: readonly SkyGradientStop[],
  to: readonly SkyGradientStop[],
  t: number
): readonly SkyGradientStop[] {
  return from.map((stop, index) => {
    const other = to[index] ?? stop;
    return {
      offset: mix(stop.offset, other.offset, t),
      color: mixRgb(stop.color, other.color, t),
    };
  });
}

function wrapYaw(yawDeg: number): number {
  return ((yawDeg % 360) + 360) % 360;
}

export function createSkyClock(): SkyClock {
  return { mode: 'auto', paused: false, hour: DAY_HOUR };
}

export function tickSkyClock(clock: SkyClock, deltaSeconds: number): SkyClock {
  if (clock.mode !== 'auto' || clock.paused) return clock;
  return { ...clock, hour: advanceSkyHour(clock.hour, deltaSeconds) };
}

export function applySkyClockMode(clock: SkyClock, mode: LightMode): SkyClock {
  if (mode === 'day') return { mode, paused: true, hour: DAY_HOUR };
  if (mode === 'night') return { mode, paused: true, hour: NIGHT_HOUR };
  return { mode: 'auto', paused: false, hour: clock.hour };
}

export function setSkyClockHour(clock: SkyClock, hour: number): SkyClock {
  return { mode: 'auto', paused: true, hour: wrapSkyHour(hour) };
}

export function setSkyClockPaused(clock: SkyClock, paused: boolean): SkyClock {
  if (clock.mode !== 'auto') return clock;
  return { ...clock, paused };
}

export function formatSkyHour(hour: number): string {
  const wrapped = wrapSkyHour(hour);
  const totalMinutes = Math.round(wrapped * 60) % (24 * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}
