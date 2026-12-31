import { seasonStart, type Season as GameSeason } from '../game/clock';
import { BALANCE } from '../game/balance';
import type { Colony } from '../game/colony';
import type { Ambiance, Season } from './sequence';

const GAME_SEASON: Record<Season, GameSeason> = {
  spring: 'spring',
  summer: 'lateSummer',
  autumn: 'autumn',
  winter: 'winter',
};

/** Une heure décimale, écrite comme sur une horloge : 17.5 donne « 17 h 30 ». */
export function clockLabel(hour: number): string {
  const minutes = Math.round(hour * 60);
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
}

/** Un jour au milieu de la saison, la deuxième année : la première n’a pas de printemps. */
export function dayInSeason(season: Season): number {
  return seasonStart(2, GAME_SEASON[season])! + Math.floor(BALANCE.seasonDays / 2);
}

/** La vallée vide et figée, à l’heure et à la saison du plan : la scène en tire la neige, la glace et les feuilles. */
export function ambianceColony(base: Colony, ambiance: Ambiance): Colony {
  return { ...base, people: [], paused: true, day: dayInSeason(ambiance.season), hour: ambiance.hour };
}
