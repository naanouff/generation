import { describe, expect, it } from 'vitest';
import { lightingFor, sunRotationFor } from '../src/mocup/lighting';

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
});

function luminance(color: readonly [number, number, number]): number {
  return 0.2126 * color[0] + 0.7152 * color[1] + 0.0722 * color[2];
}
