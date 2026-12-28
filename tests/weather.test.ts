import { describe, expect, it } from 'vitest';
import type { ShaderGraph } from '@naanouff/w3dts-core';
import valleyGroundGraph from '../public/shader-graphs/ValleyGroundPBR.json';
import valleyGrassGraph from '../public/shader-graphs/ValleyGrassPBR.json';
import valleyLitGraph from '../public/graphs/ValleyLitGraph.json';
import { weatherLook } from '../src/mocup/weather';
import { DEFAULT_MOCKUP_SETTINGS, clampMockupSettings } from '../src/mocup/mockupSettings';
import { VALLEY_WORLD_SIZE } from '../src/mocup/blockout/valleyGraph';
import {
  WEATHER_RAIN_COUNT,
  WEATHER_SNOW_COUNT,
  weatherPrecipEmitChance,
  weatherPrecipGraphs,
  weatherPrecipPlaying,
} from '../src/mocup/blockout/weatherPrecip';

describe('valley weather tests', () => {
  it('starts clear and only accepts rain, fog or snow as weather tests', () => {
    expect(DEFAULT_MOCKUP_SETTINGS.weather).toBe('clear');
    expect(clampMockupSettings({ weather: 'rain' }).weather).toBe('rain');
    expect(clampMockupSettings({ weather: 'storm' as 'rain' }).weather).toBe('clear');
  });

  it('changes atmosphere and terrain for rain, fog and snow', () => {
    const clear = weatherLook('clear');
    const rain = weatherLook('rain');
    const fog = weatherLook('fog');
    const snow = weatherLook('snow');

    expect(clear.fogDensity).toBe(0);
    expect(clear.wetness).toBe(0);
    expect(clear.snow).toBe(0);
    expect(clear.precip).toBe('none');
    expect(clear.caustics).toBe(true);
    expect(rain.caustics).toBe(false);
    expect(fog.caustics).toBe(false);
    expect(snow.caustics).toBe(false);
    expect([clear.ice, rain.ice, fog.ice, snow.ice]).toEqual([false, false, false, true]);

    expect(rain.wetness).toBeGreaterThan(0.4);
    expect(rain.precip).toBe('rain');
    expect(rain.sunScale).toBeLessThan(clear.sunScale);

    expect(fog.fogDensity).toBeGreaterThan(rain.fogDensity);
    expect(fog.precip).toBe('none');

    expect(snow.snow).toBeGreaterThan(0.5);
    expect(snow.precip).toBe('snow');
    expect(snow.wetness).toBeLessThan(rain.wetness);

    expect(clear.precip).not.toBe('rain');
    expect(fog.precip).not.toBe('rain');
    expect(snow.precip).not.toBe('rain');
  });

  it('paints weather onto the ground and grass, and fogs the lit scene', () => {
    const ground = valleyGroundGraph as unknown as ShaderGraph & {
      properties: Record<string, unknown>;
    };
    const grass = valleyGrassGraph as unknown as ShaderGraph & {
      properties: Record<string, unknown>;
    };
    const passNames = valleyLitGraph.passes.map((pass) => pass.name);

    expect(ground.properties.weatherWet).toBeDefined();
    expect(ground.properties.weatherSnow).toBeDefined();
    expect(grass.properties.weatherWet).toBeDefined();
    expect(grass.properties.weatherSnow).toBeDefined();
    expect(passNames).toContain('04e_Fog');
    expect(passNames.indexOf('04e_Fog')).toBeGreaterThan(passNames.indexOf('04_Transparents'));
    expect(passNames.indexOf('05_ToneMapping')).toBeGreaterThan(passNames.indexOf('04e_Fog'));
  });

  it('emits rain and snow across the valley instead of a camp strip', () => {
    const graphs = weatherPrecipGraphs();
    const cases = [
      { graph: graphs.rain, count: WEATHER_RAIN_COUNT },
      { graph: graphs.snow, count: WEATHER_SNOW_COUNT },
    ];

    for (const { graph, count } of cases) {
      const emit = graph.nodes.find((node) => node.type === 'EmitPoint');
      const spread = emitNumber(emit?.properties, 'spread');
      const rate = emitNumber(emit?.properties, 'rate');
      expect(spread).toBeGreaterThanOrEqual(VALLEY_WORLD_SIZE / 2);
      expect(weatherPrecipEmitChance(rate, count)).toBeGreaterThanOrEqual(1);
    }
  });

  it('stops rain and snow while the colony is paused', () => {
    expect(weatherPrecipPlaying('rain', false)).toBe(true);
    expect(weatherPrecipPlaying('snow', false)).toBe(true);
    expect(weatherPrecipPlaying('rain', true)).toBe(false);
    expect(weatherPrecipPlaying('snow', true)).toBe(false);
    expect(weatherPrecipPlaying('none', false)).toBe(false);
  });
});

function emitNumber(properties: Record<string, unknown> | undefined, key: string): number {
  const value = properties?.[key];
  return typeof value === 'number' ? value : 0;
}
