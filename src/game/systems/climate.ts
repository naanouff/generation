import { BALANCE } from '../balance';
import { seasonForDay, type Season } from '../clock';
import type { Colony } from '../colony';
import { resolveModifiers } from '../kernel/modifiers';

const SEASON_TEMP_C: Record<Season, number> = {
  lateSummer: BALANCE.lateSummerTempC,
  autumn: BALANCE.autumnTempC,
  winter: BALANCE.winterTempC,
  spring: BALANCE.springTempC,
};

export function outdoorTempC(colony: Colony): number {
  const cycle = Math.cos(((colony.hour - 15) / 24) * Math.PI * 2);
  return seasonalTempC(colony.day, colony.hour) + BALANCE.tempAmplitudeC * cycle + resolveModifiers(colony).outdoorTempOffsetC;
}

/** D’une saison à l’autre, la température glisse sur les deux jours qui entourent le changement. */
function seasonalTempC(day: number, hour: number): number {
  const today = SEASON_TEMP_C[seasonForDay(day)];
  const share = hour / 24;
  const yesterday = SEASON_TEMP_C[seasonForDay(Math.max(1, day - 1))];
  const tomorrow = SEASON_TEMP_C[seasonForDay(day + 1)];
  return today + ((yesterday - today) * (1 - share)) / 2 + ((tomorrow - today) * share) / 2;
}
