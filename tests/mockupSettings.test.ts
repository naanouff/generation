import { describe, expect, it } from 'vitest';
import {
  ATELIER_STORAGE_KEY,
  DEFAULT_MOCKUP_SETTINGS,
  GRASS_DRAW_DISTANCE_MAX,
  clampMockupSettings,
  loadMockupSettings,
  saveMockupSettings,
} from '../src/mocup/mockupSettings';
import { formatDrawCalls, formatFps, formatFrameMs, readFrameDebug } from '../src/mocup/frameDebug';
import { grassWindStrength } from '../src/mocup/blockout/grassField';

describe('atelier mockup settings', () => {
  it('starts on the accepted auto day look with a full meadow', () => {
    expect(DEFAULT_MOCKUP_SETTINGS.lightMode).toBe('auto');
    expect(DEFAULT_MOCKUP_SETTINGS.cyclePaused).toBe(false);
    expect(DEFAULT_MOCKUP_SETTINGS.skyHour).toBe(11);
    expect(DEFAULT_MOCKUP_SETTINGS.grassVisible).toBe(true);
    expect(DEFAULT_MOCKUP_SETTINGS.grassDensity).toBe(1);
    expect(DEFAULT_MOCKUP_SETTINGS.grassDrawDistance).toBe(GRASS_DRAW_DISTANCE_MAX);
    expect(DEFAULT_MOCKUP_SETTINGS.grassWind).toBe(true);
    expect(DEFAULT_MOCKUP_SETTINGS.shadows).toBe(true);
    expect(DEFAULT_MOCKUP_SETTINGS.hbao).toBe(true);
    expect(DEFAULT_MOCKUP_SETTINGS.depthOfField).toBe(true);
    expect(DEFAULT_MOCKUP_SETTINGS.motionBlur).toBe(true);
    expect(DEFAULT_MOCKUP_SETTINGS.panelOpen).toBe(false);
    expect(DEFAULT_MOCKUP_SETTINGS.performanceVisible).toBe(true);
    expect(DEFAULT_MOCKUP_SETTINGS.navMeshVisible).toBe(false);
    expect(DEFAULT_MOCKUP_SETTINGS.agentVisionVisible).toBe(false);
    expect(DEFAULT_MOCKUP_SETTINGS.agentWaypointsVisible).toBe(false);
    expect(DEFAULT_MOCKUP_SETTINGS.agentFootprintVisible).toBe(false);
  });

  it('round-trips settings through storage and falls back when the entry is broken', () => {
    const storage = memoryStorage();
    const saved = {
      ...DEFAULT_MOCKUP_SETTINGS,
      lightMode: 'night' as const,
      grassDensity: 0.4,
      panelOpen: false,
    };

    saveMockupSettings(saved, storage);
    expect(storage.getItem(ATELIER_STORAGE_KEY)).toBeTruthy();
    expect(loadMockupSettings(storage)).toEqual(clampMockupSettings(saved));

    saveMockupSettings(
      {
        ...DEFAULT_MOCKUP_SETTINGS,
        navMeshVisible: true,
        agentVisionVisible: true,
        agentWaypointsVisible: true,
        agentFootprintVisible: true,
      },
      storage
    );
    expect(loadMockupSettings(storage).navMeshVisible).toBe(true);
    expect(loadMockupSettings(storage).agentVisionVisible).toBe(true);
    expect(loadMockupSettings(storage).agentWaypointsVisible).toBe(true);
    expect(loadMockupSettings(storage).agentFootprintVisible).toBe(true);

    storage.setItem(ATELIER_STORAGE_KEY, '{not-json');
    expect(loadMockupSettings(storage)).toEqual(DEFAULT_MOCKUP_SETTINGS);

    storage.setItem(ATELIER_STORAGE_KEY, JSON.stringify({ grassDensity: 4, skyHour: 99 }));
    const repaired = loadMockupSettings(storage);
    expect(repaired.grassDensity).toBe(1);
    expect(repaired.skyHour).toBeGreaterThanOrEqual(0);
    expect(repaired.skyHour).toBeLessThan(24);
  });

  it('maps wind on and off to the meadow strengths', () => {
    expect(grassWindStrength(true)).toBe(0.22);
    expect(grassWindStrength(false)).toBe(0);
  });
});

describe('atelier frame debug labels', () => {
  it('formats fps, frame time and draw calls from samples', () => {
    expect(formatFps(59.6)).toBe('60 FPS');
    expect(formatFrameMs(16.66)).toBe('16.7 ms');
    expect(formatDrawCalls(128)).toBe('128 draws');
  });

  it('adds the memory of the game and of the graphics card, when the browser gives it', () => {
    const megabyte = 1024 * 1024;
    const source = {
      getFPS: () => 100,
      getFrameTime: () => 10,
      getDrawCalls: () => 158,
      scriptBytes: () => 164 * megabyte as number | null,
      gpuBytes: () => 812.4 * megabyte,
    };
    expect(readFrameDebug(source)).toBe('100 FPS · 10.0 ms · 158 draws · RAM 164 Mo · VRAM 812 Mo');
    expect(readFrameDebug({ ...source, scriptBytes: () => null })).toBe(
      '100 FPS · 10.0 ms · 158 draws · VRAM 812 Mo'
    );
  });
});

function memoryStorage(): Pick<Storage, 'getItem' | 'setItem'> {
  const data = new Map<string, string>();
  return {
    getItem(key: string) {
      return data.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      data.set(key, value);
    },
  };
}
