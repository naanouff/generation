import { describe, expect, it } from 'vitest';
import { compileParticleGraph, validateParticleGraph } from '@naanouff/w3dts-particles';
import { PRECIPITATION_NODE } from '../src/mocup/blockout/precipitationNode';
import type { ShaderGraph } from '@naanouff/w3dts-core';
import valleyGroundGraph from '../public/shader-graphs/ValleyGroundPBR.json';
import valleyGrassGraph from '../public/shader-graphs/ValleyGrassPBR.json';
import valleyLitGraph from '../public/graphs/ValleyLitGraph.json';
import { blendWeatherLook, weatherLook } from '../src/mocup/weather';
import { DEFAULT_MOCKUP_SETTINGS, clampMockupSettings } from '../src/mocup/mockupSettings';
import { VALLEY_WORLD_SIZE } from '../src/mocup/blockout/valleyGraph';
import {
  fallShares,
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
    expect(clear.precip).toBe('none');
    expect(clear.caustics).toBe(1);
    expect(rain.caustics).toBe(0);
    expect(fog.caustics).toBe(0);
    expect(snow.caustics).toBe(0);

    expect(rain.wetness).toBeGreaterThan(0.4);
    expect(rain.precip).toBe('rain');
    expect(rain.sunScale).toBeLessThan(clear.sunScale);

    expect(fog.fogDensity).toBeGreaterThan(rain.fogDensity);
    expect(fog.precip).toBe('none');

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
    expect(ground.properties.season).toBeDefined();
    expect(grass.properties.weatherWet).toBeDefined();
    expect(grass.properties.season).toBeDefined();
    expect(passNames).toContain('04e_Fog');
    expect(passNames.indexOf('04e_Fog')).toBeGreaterThan(passNames.indexOf('04_Transparents'));
    expect(passNames.indexOf('05_ToneMapping')).toBeGreaterThan(passNames.indexOf('04e_Fog'));
  });

  it('keeps rain and snow falling evenly over the whole valley, never born or dying in waves', () => {
    for (const graph of Object.values(weatherPrecipGraphs())) {
      const fall = graph.nodes.find((node) => node.type === PRECIPITATION_NODE);
      expect(emitNumber(fall?.properties, 'spread')).toBeGreaterThanOrEqual(VALLEY_WORLD_SIZE / 2);
      expect(graph.nodes.some((node) => node.type === 'EmitPoint' || node.type === 'KillByAge')).toBe(false);
      expect(validateParticleGraph(graph).ok).toBe(true);
      // Chaque goutte part de sa propre place dans la chute et tourne d’après l’horloge.
      expect(compileParticleGraph(graph).wgsl).toMatch(/turns = sim\.time \* pace \/ [\d.]+ \+ own\.x/);
    }
  });

  it('draws rain as thin streaks and snow as slow round flakes', () => {
    const { rain, snow } = weatherPrecipGraphs();
    const of = (graph: typeof rain, key: string) => emitNumber(graph.nodes[0]!.properties, key);
    expect(of(rain, 'length')).toBeGreaterThan(of(rain, 'width') * 10);
    expect(of(snow, 'length')).toBe(of(snow, 'width'));
    expect(of(snow, 'speed')).toBeLessThan(of(rain, 'speed') / 5);
    expect(of(snow, 'sway')).toBeGreaterThan(0);
  });

  it('makes a storm darker, thicker and windier than the same weather when calm', () => {
    for (const [calm, storm] of [['rain', 'rainstorm'], ['snow', 'snowstorm']] as const) {
      const [before, after] = [weatherLook(calm), weatherLook(storm)];
      expect(after.precip).toBe(before.precip);
      expect(after.sunScale).toBeLessThan(before.sunScale);
      expect(after.fogDensity).toBeGreaterThan(before.fogDensity);
      expect(after.clouds.speed).toBeGreaterThan(before.clouds.speed);
      const graphs = weatherPrecipGraphs();
      const wind = (kind: typeof calm | typeof storm) => emitNumber(graphs[kind].nodes[0]!.properties, 'wind');
      expect(wind(storm)).toBeGreaterThan(wind(calm));
    }
  });

  it('hands the fall over from the calm shower to the storm', () => {
    expect(fallShares(1, 0, 0)).toEqual({ rain: 1, snow: 0, rainstorm: 0, snowstorm: 0, snowdrift: 0 });
    expect(fallShares(0, 1, 1)).toEqual({ rain: 0, snow: 0, rainstorm: 0, snowstorm: 1, snowdrift: 1 });
  });

  it('stops rain and snow while the colony is paused', () => {
    expect(weatherPrecipPlaying(1, false)).toBe(true);
    expect(weatherPrecipPlaying(0.2, false)).toBe(true);
    expect(weatherPrecipPlaying(1, true)).toBe(false);
    expect(weatherPrecipPlaying(0, false)).toBe(false);
  });

  it('turns from one weather to the next, the rain thinning out while the snow comes', () => {
    const [rain, snow] = [weatherLook('rain'), weatherLook('snow')];
    const half = blendWeatherLook(rain, snow, 0.5);
    expect(half.rain).toBeCloseTo(0.5);
    expect(half.snowfall).toBeCloseTo(0.5);
    expect(half.fogDensity).toBeCloseTo((rain.fogDensity + snow.fogDensity) / 2);
    expect(half.clouds.density).toBeCloseTo((rain.clouds.density + snow.clouds.density) / 2);
    expect(half.precip).toBe('snow');
    expect(blendWeatherLook(rain, snow, 1)).toBe(snow);
  });
});

function emitNumber(properties: Record<string, unknown> | undefined, key: string): number {
  const value = properties?.[key];
  return typeof value === 'number' ? value : 0;
}
