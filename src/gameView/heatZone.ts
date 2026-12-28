import { structureById, type Colony } from '../game/colony';
import { structureDef } from '../game/model/structures';
import type { SelectionTarget } from './selection';

export type HeatZone = { x: number; z: number; radiusM: number };

const REVEAL_SECONDS = 0.45;

export function heatZoneOf(colony: Colony, target: SelectionTarget | null): HeatZone | null {
  if (target?.kind !== 'building') return null;
  const structure = structureById(colony, target.id);
  if (!structure || structure.state !== 'standing' || structure.lit !== true) return null;
  const heat = structureDef(structure.kind)?.heatSource;
  if (!heat) return null;
  return { x: structure.position.x, z: structure.position.z, radiusM: heat.radiusM };
}

export function easeHeatReveal(reveal: number, shown: boolean, deltaSeconds: number): number {
  const step = deltaSeconds / REVEAL_SECONDS;
  return Math.min(1, Math.max(0, reveal + (shown ? step : -step)));
}

/** The zone spreads out of the fire while it appears. `radiusM` is exact once `reveal` reaches 1. */
export function heatZoneUniform(
  zone: HeatZone | null,
  reveal: number
): [number, number, number, number] {
  if (!zone || reveal <= 0) return [0, 0, 0, 0];
  const spread = 1 - (1 - reveal) ** 3;
  return [zone.x, zone.z, zone.radiusM * spread, reveal];
}
