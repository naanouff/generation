export const WEATHER_MODES = ['clear', 'rain', 'fog', 'snow'] as const;

export type WeatherMode = (typeof WEATHER_MODES)[number];

export type WeatherPrecip = 'none' | 'rain' | 'snow';

export type WeatherLook = {
  fogDensity: number;
  fogHeightFalloff: number;
  fogHeight: number;
  fogScattering: number;
  wetness: number;
  snow: number;
  precip: WeatherPrecip;
  sunScale: number;
  skyMute: number;
  caustics: boolean;
};

export function isWeatherMode(value: unknown): value is WeatherMode {
  return WEATHER_MODES.includes(value as WeatherMode);
}

export function weatherLook(mode: WeatherMode): WeatherLook {
  if (mode === 'rain') {
    return {
      fogDensity: 0.008,
      fogHeightFalloff: 0.08,
      fogHeight: 1.2,
      fogScattering: 0.35,
      wetness: 0.72,
      snow: 0,
      precip: 'rain',
      sunScale: 0.52,
      skyMute: 0.45,
      caustics: false,
    };
  }

  if (mode === 'fog') {
    return {
      fogDensity: 0.02,
      fogHeightFalloff: 0.12,
      fogHeight: 0.6,
      fogScattering: 0.55,
      wetness: 0.22,
      snow: 0,
      precip: 'none',
      sunScale: 0.68,
      skyMute: 0.55,
      caustics: false,
    };
  }

  if (mode === 'snow') {
    return {
      fogDensity: 0.012,
      fogHeightFalloff: 0.1,
      fogHeight: 0.8,
      fogScattering: 0.48,
      wetness: 0.12,
      snow: 0.78,
      precip: 'snow',
      sunScale: 0.62,
      skyMute: 0.5,
      caustics: false,
    };
  }

  return {
    fogDensity: 0,
    fogHeightFalloff: 0.1,
    fogHeight: 0,
    fogScattering: 0.4,
    wetness: 0,
    snow: 0,
    precip: 'none',
    sunScale: 1,
    skyMute: 0,
    caustics: true,
  };
}
