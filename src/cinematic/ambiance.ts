import { seasonStart, type Season as GameSeason } from '../game/clock';
import { BALANCE } from '../game/balance';
import type { Colony } from '../game/colony';
import type { Ambiance, CameraKey, Season, Vec3 } from './sequence';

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

/** Vers où est le disque du soleil. Le même calcul que `procedural_skybox_realtime.wgsl`. */
export function sunDirection(hour: number): Vec3 {
  const angle = ((hour - 6) / 24) * Math.PI * 2;
  const [x, y, z] = [Math.cos(angle), Math.sin(angle), 0.2];
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}

/** Un jour au milieu de la saison, la deuxième année : la première n’a pas de printemps. */
export function dayInSeason(season: Season): number {
  return seasonStart(2, GAME_SEASON[season])! + Math.floor(BALANCE.seasonDays / 2);
}

/** La vallée vide et figée, à l’heure et à la saison du plan : la scène en tire la neige, la glace et les feuilles. */
export function ambianceColony(base: Colony, ambiance: Ambiance): Colony {
  return { ...base, people: [], paused: true, day: dayInSeason(ambiance.season), hour: ambiance.hour };
}

/** Au-dessus de cette hauteur, la caméra ne verrait plus tomber que de loin ce qui tombe sur le décor. */
const HIGH_CAMERA = 12;
/** Où se place le bas de la chute sous une caméra haute. Elle dépasse ainsi de loin au-dessus, et commence devant elle. */
const FALL_BELOW = 17;
/** La nappe de brouillard monte jusqu’à dix mètres sous une caméra haute. */
const FOG_BELOW = 10;
const FALL_AHEAD = 15;

type Place = { x: number; y: number; z: number };

/** De combien la nappe de brouillard monte pour qu’une caméra haute la voie. */
export function fogLift(camera: readonly CameraKey[], ground: number): number {
  const high = meanOf(camera, ({ eye }) => eye[1]);
  return high < ground + HIGH_CAMERA ? 0 : high - FOG_BELOW - ground;
}

function meanOf(camera: readonly CameraKey[], pick: (key: CameraKey) => number): number {
  return camera.reduce((sum, key) => sum + pick(key), 0) / Math.max(1, camera.length);
}

/** Où tombent la pluie et la neige : sur le décor, ou devant la caméra quand elle filme de haut. */
export function fallPlace(camera: readonly CameraKey[], ground: Place): Place {
  if (camera.length === 0) return ground;
  const mean = (pick: (key: CameraKey) => number): number => meanOf(camera, pick);
  const high = mean(({ eye }) => eye[1]);
  if (high < ground.y + HIGH_CAMERA) return ground;
  const [dx, dz] = [mean(({ eye, target }) => target[0] - eye[0]), mean(({ eye, target }) => target[2] - eye[2])];
  const flat = Math.hypot(dx, dz) || 1;
  return {
    x: mean(({ eye }) => eye[0]) + (dx / flat) * FALL_AHEAD,
    y: high - FALL_BELOW,
    z: mean(({ eye }) => eye[2]) + (dz / flat) * FALL_AHEAD,
  };
}
