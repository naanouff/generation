import type { ResourceManager } from '@naanouff/w3dts-core';
import type { Colony } from '../../game/colony';
import { seasonForDay } from '../../game/clock';
import { seasonLookAt, shownDay, type SeasonLook } from '../../gameView/seasonLook';
import { setValleyWaterIce } from '../blockout/materials';
import type { MeadowScatterHandle } from '../blockout/meadowScatter';
import type { RiverLifeHandle } from '../blockout/riverIce';
import { setSeasonOnMaterials } from '../blockout/seasonMaterials';

/** Finesse des changements qui réécrivent des instances : assez pour l’œil, sans écrire à chaque image. */
const STEPS = 24;

export type SeasonScene = {
  look: SeasonLook;
  springSince: number | null;
  applied: { ice: number; bloom: number; frozen: boolean };
};

export function createSeasonScene(): SeasonScene {
  return { look: seasonLookAt(1, 0), springSince: null, applied: { ice: 0, bloom: 1, frozen: false } };
}

export function syncSeasonScene(
  season: SeasonScene,
  colony: Pick<Colony, 'day' | 'hour'>,
  now: number,
  targets: { resourceManager: ResourceManager; meadow: MeadowScatterHandle; river: RiverLifeHandle }
): SeasonLook {
  const spring = seasonForDay(colony.day) === 'spring';
  season.springSince = spring ? (season.springSince ?? now) : null;
  const elapsed = season.springSince === null ? 0 : (now - season.springSince) / 1000;
  const look = seasonLookAt(shownDay(colony.day, elapsed), colony.hour);
  season.look = look;

  setSeasonOnMaterials(targets.resourceManager, look);
  const next = { ice: stepped(look.ice, 128), bloom: stepped(look.bloom, STEPS), frozen: look.ice > 0.4 };
  const { applied } = season;
  if (next.ice !== applied.ice) setValleyWaterIce(targets.resourceManager, next.ice);
  if (next.bloom !== applied.bloom) targets.meadow.setBloom(next.bloom);
  if (next.bloom !== applied.bloom || next.frozen !== applied.frozen) targets.river.setSeason(next.bloom, next.frozen);
  season.applied = next;
  return look;
}

export function stepped(share: number, steps = STEPS): number {
  return Math.round(share * steps) / steps;
}
