import { describe, expect, it } from 'vitest';
import valleyLitGraph from '../public/graphs/ValleyLitGraph.json';
import skyShader from '../public/shaders/skybox/procedural_skybox_realtime.wgsl?raw';
import { rampStops, skyGradientFor } from '../src/mocup/sky';
import { weatherLook } from '../src/mocup/weather';

describe('valley skybox', () => {
  it('drifts a few clouds in fine weather and covers the sky under rain and snow', () => {
    const clear = weatherLook('clear').clouds;
    const sky = valleyLitGraph.passes.find((pass) => pass.name === '03_Skybox');

    expect(clear.density).toBeGreaterThan(0.3);
    expect(clear.density).toBeLessThan(0.55);
    expect(clear.speed).toBeGreaterThan(0);
    expect(sky?.skyboxParams?.clouds).toEqual(clear);
    for (const mode of ['rain', 'snow'] as const) {
      expect(weatherLook(mode).clouds.density).toBeGreaterThan(0.8);
      expect(weatherLook(mode).clouds.brightness).toBeLessThan(clear.brightness);
    }
  });

  it('keeps an overcast night dark', () => {
    const luminance = (hour: number) => Math.max(...skyGradientFor(hour, 0.5).flatMap((stop) => stop.color));

    expect(luminance(23)).toBeLessThan(0.2);
    expect(luminance(12)).toBeGreaterThan(0.5);
  });

  it('hands the engine colours it can store without losing a carry, so no texel drops to half', () => {
    for (let hour = 0; hour < 24; hour += 0.25) {
      const source = skyGradientFor(hour, 0);
      const ramp = rampStops(source);
      expect(ramp[0]!.color[2]).toBeCloseTo(source[0]!.color[2], 3);
      expect(ramp.at(-1)!.color[2]).toBeCloseTo(source.at(-1)!.color[2], 3);
      ramp.forEach(({ color }, texel) => {
        for (const [channel, value] of color.entries()) {
          const mantissa = value / 2 ** (Math.floor(Math.log2(value)) - 10);
          expect(Number.isInteger(mantissa)).toBe(true);
          const before = ramp[texel - 1]?.color[channel];
          if (before !== undefined) expect(Math.abs(value - before)).toBeLessThan(0.01);
        }
      });
    }
  });

  it('draws stars as fixed discs at least one pixel wide, never as noise tied to time', () => {
    const stars = skyShader.slice(skyShader.indexOf('fn star_field'), skyShader.indexOf('fn cloud_thickness'));

    expect(stars).toContain('max(size, pixel)');
    expect(stars).not.toContain('totalTime');
    expect(skyShader).not.toContain('starSeed');
    expect(skyShader).toContain('stars * nightFactor * (1.0 - overcast)');
  });
});
