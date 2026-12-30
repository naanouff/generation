import {
  GRASS_DRAW_DISTANCE_MAX,
  GRASS_DRAW_DISTANCE_MIN,
  clampGrassDensity,
  clampGrassDrawDistance,
} from './blockout/grassField';
import { DAY_HOUR, wrapSkyHour, type LightMode } from './lighting';
import { isWeatherMode, type WeatherMode } from './weather';

export { GRASS_DRAW_DISTANCE_MAX, GRASS_DRAW_DISTANCE_MIN };

export const ATELIER_STORAGE_KEY = 'tison.mocup.atelier';

export type MockupSettings = {
  lightMode: LightMode;
  cyclePaused: boolean;
  skyHour: number;
  grassVisible: boolean;
  grassDensity: number;
  grassDrawDistance: number;
  grassWind: boolean;
  shadows: boolean;
  hbao: boolean;
  depthOfField: boolean;
  motionBlur: boolean;
  panelOpen: boolean;
  performanceVisible: boolean;
  weather: WeatherMode;
  navMeshVisible: boolean;
  agentVisionVisible: boolean;
  agentWaypointsVisible: boolean;
  agentFootprintVisible: boolean;
};

export type MockupStorage = Pick<Storage, 'getItem' | 'setItem'>;

export const DEFAULT_MOCKUP_SETTINGS: MockupSettings = {
  lightMode: 'auto',
  cyclePaused: false,
  skyHour: DAY_HOUR,
  grassVisible: true,
  grassDensity: 1,
  grassDrawDistance: GRASS_DRAW_DISTANCE_MAX,
  grassWind: true,
  shadows: true,
  hbao: true,
  depthOfField: true,
  motionBlur: true,
  panelOpen: false,
  performanceVisible: true,
  weather: 'clear',
  navMeshVisible: false,
  agentVisionVisible: false,
  agentWaypointsVisible: false,
  agentFootprintVisible: false,
};

const LIGHT_MODES: readonly LightMode[] = ['auto', 'day', 'night'];

export function clampMockupSettings(input: Partial<MockupSettings> | null | undefined): MockupSettings {
  const source = input ?? {};
  const lightMode = LIGHT_MODES.includes(source.lightMode as LightMode)
    ? (source.lightMode as LightMode)
    : DEFAULT_MOCKUP_SETTINGS.lightMode;

  return {
    lightMode,
    cyclePaused: asBoolean(source.cyclePaused, DEFAULT_MOCKUP_SETTINGS.cyclePaused),
    skyHour: clampHour(source.skyHour),
    grassVisible: asBoolean(source.grassVisible, DEFAULT_MOCKUP_SETTINGS.grassVisible),
    grassDensity: clampGrassDensity(
      typeof source.grassDensity === 'number' ? source.grassDensity : DEFAULT_MOCKUP_SETTINGS.grassDensity
    ),
    grassDrawDistance: clampGrassDrawDistance(
      typeof source.grassDrawDistance === 'number'
        ? source.grassDrawDistance
        : DEFAULT_MOCKUP_SETTINGS.grassDrawDistance
    ),
    grassWind: asBoolean(source.grassWind, DEFAULT_MOCKUP_SETTINGS.grassWind),
    shadows: asBoolean(source.shadows, DEFAULT_MOCKUP_SETTINGS.shadows),
    hbao: asBoolean(source.hbao, DEFAULT_MOCKUP_SETTINGS.hbao),
    depthOfField: asBoolean(source.depthOfField, DEFAULT_MOCKUP_SETTINGS.depthOfField),
    motionBlur: asBoolean(source.motionBlur, DEFAULT_MOCKUP_SETTINGS.motionBlur),
    panelOpen: asBoolean(source.panelOpen, DEFAULT_MOCKUP_SETTINGS.panelOpen),
    performanceVisible: asBoolean(source.performanceVisible, DEFAULT_MOCKUP_SETTINGS.performanceVisible),
    weather: isWeatherMode(source.weather) ? source.weather : DEFAULT_MOCKUP_SETTINGS.weather,
    navMeshVisible: asBoolean(source.navMeshVisible, DEFAULT_MOCKUP_SETTINGS.navMeshVisible),
    agentVisionVisible: asBoolean(
      source.agentVisionVisible,
      DEFAULT_MOCKUP_SETTINGS.agentVisionVisible
    ),
    agentWaypointsVisible: asBoolean(
      source.agentWaypointsVisible,
      DEFAULT_MOCKUP_SETTINGS.agentWaypointsVisible
    ),
    agentFootprintVisible: asBoolean(
      source.agentFootprintVisible,
      DEFAULT_MOCKUP_SETTINGS.agentFootprintVisible
    ),
  };
}

export function loadMockupSettings(storage: MockupStorage): MockupSettings {
  const raw = storage.getItem(ATELIER_STORAGE_KEY);
  if (!raw) return { ...DEFAULT_MOCKUP_SETTINGS };
  try {
    return clampMockupSettings(JSON.parse(raw) as Partial<MockupSettings>);
  } catch {
    return { ...DEFAULT_MOCKUP_SETTINGS };
  }
}

export function saveMockupSettings(settings: MockupSettings, storage: MockupStorage): void {
  storage.setItem(ATELIER_STORAGE_KEY, JSON.stringify(clampMockupSettings(settings)));
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function clampHour(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_MOCKUP_SETTINGS.skyHour;
  return wrapSkyHour(value);
}
