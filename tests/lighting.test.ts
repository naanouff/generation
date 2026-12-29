import { describe, expect, it } from 'vitest';
import {
  SKY_CYCLE_SECONDS,
  advanceSkyHour,
  applySkyClockMode,
  fireFlicker,
  createSkyClock,
  formatSkyHour,
  lightingFor,
  lightingForHour,
  setSkyClockHour,
  setSkyClockPaused,
  sunRotationFor,
  sunRotationForHour,
  tickSkyClock,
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

  it('lets the fire glow breathe a little, without a visible beat or a jump', () => {
    const glow = Array.from({ length: 1200 }, (_, frame) => fireFlicker(frame / 60));
    expect(Math.min(...glow)).toBeGreaterThanOrEqual(0.9);
    expect(Math.max(...glow)).toBeLessThanOrEqual(1.1);
    expect(Math.max(...glow) - Math.min(...glow)).toBeGreaterThan(0.1);
    for (let frame = 1; frame < glow.length; frame += 1) expect(Math.abs(glow[frame]! - glow[frame - 1]!)).toBeLessThan(0.02);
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

describe('atelier sky clock', () => {
  it('advances the hour in auto and freezes the accepted day and night hours', () => {
    const started = createSkyClock();
    const later = tickSkyClock(started, SKY_CYCLE_SECONDS / 24);

    expect(started.mode).toBe('auto');
    expect(started.hour).toBe(11);
    expect(later.hour).toBeCloseTo(12, 5);

    const day = applySkyClockMode(later, 'day');
    expect(day.hour).toBe(11);
    expect(tickSkyClock(day, 30).hour).toBe(11);

    const night = applySkyClockMode(later, 'night');
    expect(night.hour).toBe(22);
    expect(tickSkyClock(night, 30).hour).toBe(22);
  });

  it('lets the hour slider park the cycle, then auto resumes from that hour', () => {
    const parked = setSkyClockHour(createSkyClock(), 16.5);
    expect(parked.mode).toBe('auto');
    expect(parked.paused).toBe(true);
    expect(parked.hour).toBe(16.5);
    expect(tickSkyClock(parked, 20).hour).toBe(16.5);

    const resumed = applySkyClockMode(parked, 'auto');
    expect(resumed.paused).toBe(false);
    expect(tickSkyClock(resumed, SKY_CYCLE_SECONDS / 24).hour).toBeCloseTo(17.5, 5);
  });

  it('pauses auto without leaving the current hour', () => {
    const paused = setSkyClockPaused(createSkyClock(), true);
    expect(tickSkyClock(paused, 40).hour).toBe(11);
  });

  it('formats the sky hour as a clock reading', () => {
    expect(formatSkyHour(11)).toBe('11:00');
    expect(formatSkyHour(22.5)).toBe('22:30');
  });
});

function luminance(color: readonly [number, number, number]): number {
  return 0.2126 * color[0] + 0.7152 * color[1] + 0.0722 * color[2];
}
