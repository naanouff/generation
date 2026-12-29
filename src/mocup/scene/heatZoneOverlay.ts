import type { ResourceManager } from '@naanouff/w3dts-core';
import { easeHeatReveal, heatZoneUniform, type HeatZone } from '../../gameView/heatZone';
import { setValleyHeatZone } from '../blockout/materials';

export type HeatZoneOverlay = {
  zone: HeatZone | null;
  reveal: number;
  lastMs: number;
};

export function createHeatZoneOverlay(): HeatZoneOverlay {
  return { zone: null, reveal: 0, lastMs: 0 };
}

export function syncHeatZoneOverlay(
  resourceManager: ResourceManager,
  overlay: HeatZoneOverlay,
  wanted: HeatZone | null,
  nowMs: number
): void {
  const delta = Math.min(0.1, (nowMs - overlay.lastMs) / 1000);
  overlay.lastMs = nowMs;
  // The last zone stays in place while it fades out.
  if (wanted) overlay.zone = wanted;
  overlay.reveal = easeHeatReveal(overlay.reveal, wanted !== null, delta);
  setValleyHeatZone(resourceManager, heatZoneUniform(overlay.zone, overlay.reveal));
}
