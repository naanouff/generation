export const WEATHER_MODES = ['clear', 'rain', 'fog', 'snow', 'rainstorm', 'snowstorm'] as const;

export type WeatherMode = (typeof WEATHER_MODES)[number];

export type WeatherPrecip = 'none' | 'rain' | 'snow';

export type WeatherClouds = {
  density: number;
  scale: number;
  speed: number;
  brightness: number;
};

export type WeatherLook = {
  fogDensity: number;
  fogHeightFalloff: number;
  fogHeight: number;
  fogScattering: number;
  wetness: number;
  precip: WeatherPrecip;
  /** Densité de ce qui tombe, de 0 à 1. */
  rain: number;
  snowfall: number;
  /** Force du vent dans ce qui tombe : 0, une averse calme ; 1, une tempête. */
  gale: number;
  sunScale: number;
  skyMute: number;
  /** Reflets du soleil au fond de l’eau, de 0 à 1. */
  caustics: number;
  clouds: WeatherClouds;
};

export function isWeatherMode(value: unknown): value is WeatherMode {
  return WEATHER_MODES.includes(value as WeatherMode);
}

export function weatherLook(mode: WeatherMode): WeatherLook {
  if (mode === 'rainstorm') {
    return {
      ...weatherLook('rain'),
      fogDensity: 0.018,
      wetness: 1,
      gale: 1,
      sunScale: 0.24,
      skyMute: 0.85,
      clouds: { density: 1, scale: 2.8, speed: 0.09, brightness: 0.24 },
    };
  }

  if (mode === 'snowstorm') {
    return {
      ...weatherLook('snow'),
      fogDensity: 0.04,
      fogHeight: 6,
      fogScattering: 0.6,
      gale: 1,
      sunScale: 0.36,
      skyMute: 0.8,
      clouds: { density: 1, scale: 2.2, speed: 0.07, brightness: 0.5 },
    };
  }

  if (mode === 'rain') {
    return {
      fogDensity: 0.008,
      fogHeightFalloff: 0.08,
      fogHeight: 1.2,
      fogScattering: 0.35,
      wetness: 0.72,
      precip: 'rain',
      rain: 1,
      snowfall: 0,
      gale: 0,
      sunScale: 0.52,
      skyMute: 0.45,
      caustics: 0,
      clouds: { density: 0.92, scale: 2.4, speed: 0.03, brightness: 0.5 },
    };
  }

  if (mode === 'fog') {
    return {
      fogDensity: 0.02,
      fogHeightFalloff: 0.12,
      fogHeight: 0.6,
      fogScattering: 0.55,
      wetness: 0.22,
      precip: 'none',
      rain: 0,
      snowfall: 0,
      gale: 0,
      sunScale: 0.68,
      skyMute: 0.55,
      caustics: 0,
      clouds: { density: 0.72, scale: 0.9, speed: 0.004, brightness: 0.68 },
    };
  }

  if (mode === 'snow') {
    return {
      fogDensity: 0.012,
      fogHeightFalloff: 0.1,
      fogHeight: 0.8,
      fogScattering: 0.48,
      wetness: 0.12,
      precip: 'snow',
      rain: 0,
      snowfall: 1,
      gale: 0,
      sunScale: 0.62,
      skyMute: 0.5,
      caustics: 0,
      clouds: { density: 0.88, scale: 2, speed: 0.016, brightness: 0.72 },
    };
  }

  return {
    fogDensity: 0,
    fogHeightFalloff: 0.1,
    fogHeight: 0,
    fogScattering: 0.4,
    wetness: 0,
    precip: 'none',
    rain: 0,
    snowfall: 0,
    gale: 0,
    sunScale: 1,
    skyMute: 0,
    caustics: 1,
    clouds: { density: 0.5, scale: 3.2, speed: 0.012, brightness: 1.15 },
  };
}

/** Un temps qui en remplace un autre : tout glisse ensemble, la pluie faiblit pendant que la neige arrive. */
export function blendWeatherLook(from: WeatherLook, to: WeatherLook, share: number): WeatherLook {
  if (share >= 1) return to;
  const clouds = mixNumbers(from.clouds, to.clouds, share);
  return { ...mixNumbers({ ...from, clouds: 0 }, { ...to, clouds: 0 }, share), precip: to.precip, clouds };
}

function mixNumbers<T extends object>(from: T, to: T, share: number): T {
  const mixed = Object.entries(to).map(([key, value]) => {
    const start = from[key as keyof T];
    return [key, typeof value === 'number' && typeof start === 'number' ? start + (value - start) * share : value];
  });
  return Object.fromEntries(mixed) as T;
}
