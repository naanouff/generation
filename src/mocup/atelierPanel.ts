import { iconMarkup, paintIcons } from '../hud/icons';
import { setTip } from '../hud/tooltip';
import { formatSkyHour, type LightMode } from './lighting';
import { isWeatherMode } from './weather';
import {
  GRASS_DRAW_DISTANCE_MAX,
  GRASS_DRAW_DISTANCE_MIN,
  type MockupSettings,
} from './mockupSettings';
import { readFrameDebug, type FrameSource } from './frameDebug';
import type { ValleyProject } from './ValleyProject';
import type { CameraPreset } from './camera';

export type AtelierPanel = {
  sync: (settings: MockupSettings, project: ValleyProject) => void;
  tickDebug: () => void;
};

type PanelHandlers = {
  onChange: (patch: Partial<MockupSettings>) => void;
  onCamera: (preset: CameraPreset) => void;
};

/** Assez lent pour se lire, et pour ne pas peser sur ce qu’il mesure. */
const READOUT_INTERVAL_MS = 250;

export function mountAtelierPanel(
  project: ValleyProject,
  frameSource: FrameSource,
  handlers: PanelHandlers
): AtelierPanel {
  const openButton = required<HTMLButtonElement>('#atelier-open');
  const panel = required<HTMLElement>('#atelier-panel');
  const hideButton = required<HTMLButtonElement>('#atelier-hide');
  const debug = required<HTMLElement>('#frame-debug');

  const modeButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-light-mode]')];
  const weatherButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-weather]')];
  const pauseButton = required<HTMLButtonElement>('#light-pause');
  const hourInput = required<HTMLInputElement>('#light-hour');
  const hourReadout = required<HTMLElement>('#light-hour-readout');
  const grassVisible = required<HTMLInputElement>('#grass-visible');
  const grassDensity = required<HTMLInputElement>('#grass-density');
  const grassDensityReadout = required<HTMLElement>('#grass-density-readout');
  const grassDistance = required<HTMLInputElement>('#grass-distance');
  const grassDistanceReadout = required<HTMLElement>('#grass-distance-readout');
  const grassWind = required<HTMLInputElement>('#grass-wind');
  const shadows = required<HTMLInputElement>('#render-shadows');
  const hbao = required<HTMLInputElement>('#render-hbao');
  const depthOfField = required<HTMLInputElement>('#render-depth-of-field');
  const motionBlur = required<HTMLInputElement>('#render-motion-blur');
  const debugVisible = required<HTMLInputElement>('#debug-visible');
  const debugNavmesh = required<HTMLInputElement>('#debug-navmesh');
  const debugVision = required<HTMLInputElement>('#debug-vision');
  const debugWaypoints = required<HTMLInputElement>('#debug-waypoints');
  const debugFootprint = required<HTMLInputElement>('#debug-footprint');

  grassDistance.min = String(GRASS_DRAW_DISTANCE_MIN);
  grassDistance.max = String(GRASS_DRAW_DISTANCE_MAX);

  const emit = (patch: Partial<MockupSettings>): void => {
    handlers.onChange(patch);
  };

  openButton.addEventListener('click', () => emit({ panelOpen: panel.hidden }));
  hideButton.addEventListener('click', () => emit({ panelOpen: false }));

  for (const button of modeButtons) {
    button.addEventListener('click', () => {
      const mode = button.dataset.lightMode as LightMode;
      emit({ lightMode: mode, cyclePaused: mode !== 'auto' });
    });
  }

  pauseButton.addEventListener('click', () => {
    emit({ cyclePaused: pauseButton.dataset.paused !== 'true' });
  });

  for (const button of weatherButtons) {
    button.addEventListener('click', () => {
      const weather = button.dataset.weather;
      if (!isWeatherMode(weather)) return;
      emit({ weather });
    });
  }

  hourInput.addEventListener('input', () => {
    emit({
      lightMode: 'auto',
      cyclePaused: true,
      skyHour: Number(hourInput.value),
    });
  });

  grassVisible.addEventListener('change', () => emit({ grassVisible: grassVisible.checked }));
  grassWind.addEventListener('change', () => emit({ grassWind: grassWind.checked }));
  shadows.addEventListener('change', () => emit({ shadows: shadows.checked }));
  hbao.addEventListener('change', () => emit({ hbao: hbao.checked }));
  depthOfField.addEventListener('change', () => emit({ depthOfField: depthOfField.checked }));
  motionBlur.addEventListener('change', () => emit({ motionBlur: motionBlur.checked }));
  debugVisible.addEventListener('change', () => emit({ performanceVisible: debugVisible.checked }));
  debugNavmesh.addEventListener('change', () => emit({ navMeshVisible: debugNavmesh.checked }));
  debugVision.addEventListener('change', () => emit({ agentVisionVisible: debugVision.checked }));
  debugWaypoints.addEventListener('change', () =>
    emit({ agentWaypointsVisible: debugWaypoints.checked })
  );
  debugFootprint.addEventListener('change', () =>
    emit({ agentFootprintVisible: debugFootprint.checked })
  );

  grassDensity.addEventListener('input', () => {
    grassDensityReadout.textContent = `${grassDensity.value} %`;
  });
  grassDensity.addEventListener('change', () => {
    emit({ grassDensity: Number(grassDensity.value) / 100 });
  });

  grassDistance.addEventListener('input', () => {
    grassDistanceReadout.textContent = distanceLabel(Number(grassDistance.value));
  });
  grassDistance.addEventListener('change', () => {
    emit({ grassDrawDistance: Number(grassDistance.value) });
  });

  required<HTMLButtonElement>('#camera-management').addEventListener('click', () => {
    handlers.onCamera('management');
  });
  required<HTMLButtonElement>('#camera-camp').addEventListener('click', () => {
    handlers.onCamera('camp');
  });
  required<HTMLButtonElement>('#camera-reset').addEventListener('click', () => {
    handlers.onCamera('management');
  });

  window.addEventListener('keydown', (event) => {
    if (event.key !== 'h' && event.key !== 'H') return;
    if (event.target instanceof HTMLInputElement) return;
    emit({ panelOpen: panel.hidden });
  });

  paintIcons(panel);
  let lastPause: boolean | null = null;
  let lastClosedKey = '';
  let lastReadout = 0;

  return {
    sync(settings, liveProject) {
      const clock = liveProject.getSkyClock();
      panel.hidden = !settings.panelOpen;
      openButton.setAttribute('aria-expanded', String(settings.panelOpen));
      openButton.setAttribute('aria-pressed', String(settings.panelOpen));
      debug.hidden = !settings.performanceVisible;
      if (!settings.panelOpen) {
        const closedKey = `${clock.mode}:${clock.paused}:${clock.hour}:${settings.weather}:${settings.performanceVisible}`;
        if (closedKey === lastClosedKey) return;
        lastClosedKey = closedKey;
        document.body.dataset.tod = liveProject.getTimeOfDay();
        return;
      }
      lastClosedKey = '';

      for (const button of modeButtons) {
        button.setAttribute('aria-pressed', button.dataset.lightMode === clock.mode ? 'true' : 'false');
      }

      pauseButton.disabled = clock.mode !== 'auto';
      pauseButton.dataset.paused = clock.paused ? 'true' : 'false';
      pauseButton.setAttribute('aria-pressed', clock.paused ? 'true' : 'false');
      if (lastPause !== clock.paused) {
        lastPause = clock.paused;
        setTip(pauseButton, clock.paused ? 'Reprendre' : 'Pause');
        pauseButton.innerHTML = iconMarkup(clock.paused ? 'play' : 'pause');
        paintIcons(pauseButton);
      }

      if (document.activeElement !== hourInput) hourInput.value = String(clock.hour);
      hourReadout.textContent = formatSkyHour(clock.hour);
      document.body.dataset.tod = liveProject.getTimeOfDay();

      grassVisible.checked = settings.grassVisible;
      if (document.activeElement !== grassDensity) {
        grassDensity.value = String(Math.round(settings.grassDensity * 100));
        grassDensityReadout.textContent = `${grassDensity.value} %`;
      }
      if (document.activeElement !== grassDistance) {
        grassDistance.value = String(settings.grassDrawDistance);
        grassDistanceReadout.textContent = distanceLabel(settings.grassDrawDistance);
      }
      grassWind.checked = settings.grassWind;
      for (const button of weatherButtons) {
        button.setAttribute(
          'aria-pressed',
          button.dataset.weather === settings.weather ? 'true' : 'false'
        );
      }
      shadows.checked = settings.shadows;
      hbao.checked = settings.hbao;
      depthOfField.checked = settings.depthOfField;
      motionBlur.checked = settings.motionBlur;
      debugVisible.checked = settings.performanceVisible;
      debugNavmesh.checked = settings.navMeshVisible;
      debugVision.checked = settings.agentVisionVisible;
      debugWaypoints.checked = settings.agentWaypointsVisible;
      debugFootprint.checked = settings.agentFootprintVisible;
    },
    tickDebug() {
      const now = performance.now();
      if (debug.hidden || now - lastReadout < READOUT_INTERVAL_MS) return;
      lastReadout = now;
      debug.textContent = readFrameDebug(frameSource);
    },
  };
}

function distanceLabel(distance: number): string {
  return distance >= GRASS_DRAW_DISTANCE_MAX ? 'ouverte' : `${Math.round(distance)} m`;
}

function required<T extends HTMLElement>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`Élément d’atelier introuvable : ${selector}`);
  return node;
}
