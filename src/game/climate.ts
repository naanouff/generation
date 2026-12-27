import { BALANCE } from './balance';
import { seasonForDay } from './clock';
import { coldSnapActive } from './coldSnap';
import type { Colony } from './colony';

export function outdoorTempC(colony: Colony): number {
  const season = seasonForDay(colony.day);
  const base =
    season === 'lateSummer'
      ? BALANCE.lateSummerTempC
      : season === 'autumn'
        ? BALANCE.autumnTempC
        : season === 'winter'
          ? BALANCE.winterTempC
          : BALANCE.springTempC;
  const cycle = Math.cos(((colony.hour - 15) / 24) * Math.PI * 2);
  const snap = coldSnapActive(colony) ? BALANCE.coldSnapDropC : 0;
  return base + BALANCE.tempAmplitudeC * cycle - snap;
}
