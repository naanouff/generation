import { describe, expect, it } from 'vitest';
import {
  SKY_CYCLE_SECONDS,
  advanceSkyHour,
  lightingFor,
  lightingForHour,
  sunRotationFor,
  sunRotationForHour,
  timeOfDayFromHour,
} from '../src/mocup/lighting';

describe('day and night lighting', () => {
  it('makes the fire the hot point at night and keeps colors from going gray', () => {
    const day = lightingFor('day');
    const night = lightingFor('night');

    expect(day.sunIntensity).toBeGreaterThan(night.sunIntensity);
    expect(day.sunIntensity).toBeLessThan(2.2);
    expect(night.fireIntensity).toBeGreaterThan(day.fireIntensity);
    expect(night.sunIntensity).toBeGreaterThan(0);

    const [nr, ng, nb] = night.ambientColor;
    const nightSpread = Math.max(nr, ng, nb) - Math.min(nr, ng, nb);
    expect(nightSpread).toBeGreaterThan(0.05);

    const [fr, fg, fb] = night.fireColor;
    expect(fr).toBeGreaterThan(fg);
    expect(fg).toBeGreaterThan(fb);
  });

  it('darkens the night sky without turning it gray', () => {
    const day = lightingFor('day');
    const night = lightingFor('night');
    const dayHorizon = day.skyGradient[1]?.color;
    const nightHorizon = night.skyGradient[1]?.color;

    expect(dayHorizon).toBeDefined();
    expect(nightHorizon).toBeDefined();
    if (!dayHorizon || !nightHorizon) return;

    expect(luminance(nightHorizon)).toBeLessThan(luminance(dayHorizon) * 0.35);

    const [nr, ng, nb] = nightHorizon;
    expect(Math.max(nr, ng, nb) - Math.min(nr, ng, nb)).toBeGreaterThan(0.04);
  });

  it('keeps the day sun off the zenith so simple shadows stay readable', () => {
    const day = sunRotationFor('day');
    const night = sunRotationFor('night');

    expect(day.pitchDeg).toBeLessThan(-25);
    expect(day.pitchDeg).toBeGreaterThan(-70);
    expect(night.pitchDeg).toBeLessThan(-15);
    expect(night.pitchDeg).toBeGreaterThan(-50);
  });

  it('advances the sky hour and wraps a full day', () => {
    expect(advanceSkyHour(11, 0)).toBe(11);
    const wrapped = advanceSkyHour(23.5, SKY_CYCLE_SECONDS / 24);
    expect(wrapped).toBeGreaterThanOrEqual(0);
    expect(wrapped).toBeLessThan(24);
    expect(wrapped).toBeCloseTo(0.5, 5);
  });

  it('keeps the accepted day and night looks at the snap hours', () => {
    expect(lightingForHour(11)).toEqual(lightingFor('day'));
    expect(lightingForHour(22)).toEqual(lightingFor('night'));
    expect(timeOfDayFromHour(11)).toBe('day');
    expect(timeOfDayFromHour(22)).toBe('night');
  });

  it('moves the sun across the day while keeping it off the zenith', () => {
    const morning = sunRotationForHour(8);
    const afternoon = sunRotationForHour(16);

    expect(morning.yawDeg).not.toBeCloseTo(afternoon.yawDeg, 1);
    expect(morning.pitchDeg).toBeLessThan(-25);
    expect(morning.pitchDeg).toBeGreaterThan(-70);
    expect(afternoon.pitchDeg).toBeLessThan(-25);
    expect(afternoon.pitchDeg).toBeGreaterThan(-70);
    expect(sunRotationForHour(11)).toEqual(sunRotationFor('day'));
    expect(sunRotationForHour(22)).toEqual(sunRotationFor('night'));
  });
});

function luminance(color: readonly [number, number, number]): number {
  return 0.2126 * color[0] + 0.7152 * color[1] + 0.0722 * color[2];
}
