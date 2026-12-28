import { BALANCE } from '../game/balance';

/** Ce que la saison change à l’image, en parts de 0 à 1 qui glissent d’un jour à l’autre. */
export type SeasonLook = {
  /** Les feuilles et l’herbe jaunissent. */
  autumn: number;
  /** Les feuilles tiennent encore à la branche. */
  leaves: number;
  /** Les fleurs des prés et les nénuphars. */
  bloom: number;
  /** La neige tient au sol et sur les choses. */
  snow: number;
  /** La rivière est prise. */
  ice: number;
  /** Le vert tendre du printemps. */
  spring: number;
};

const AUTUMN = BALANCE.lateSummerDays;
const WINTER = AUTUMN + BALANCE.autumnDays;
const SPRING = BALANCE.springDay - 1;
/** Le printemps gagne la partie : l’image continue seule jusqu’à la vallée reverdie. */
const THAW_DAYS = 2.6;
const THAW_SECONDS = 14;

export function seasonLookAt(day: number, hour: number): SeasonLook {
  const at = day - 1 + hour / 24;
  const spring = ramp(at, SPRING + 0.4, SPRING + 2.4);
  return {
    autumn: ramp(at, AUTUMN - 1.5, AUTUMN + 4) * (1 - spring),
    leaves: 1 - ramp(at, WINTER - 4.5, WINTER - 0.8) + spring,
    bloom: 1 - ramp(at, AUTUMN + 2, WINTER - 2) + spring,
    snow: ramp(at, WINTER - 0.5, WINTER + 2) * (1 - ramp(at, SPRING - 0.8, SPRING + 1.6)),
    ice: ramp(at, WINTER - 0.6, WINTER) * (1 - ramp(at, SPRING, SPRING + 1)),
    spring,
  };
}

/** Le jour montré à l’écran : celui de la partie, puis le dégel une fois l’hiver passé. */
export function shownDay(day: number, secondsSinceSpring: number): number {
  return day + THAW_DAYS * Math.min(1, Math.max(0, secondsSinceSpring) / THAW_SECONDS);
}

/** La part de feuilles d’une plante donnée : chacune perd et retrouve les siennes à son heure. */
export function ownShare(share: number, own: number): number {
  const spread = 0.35;
  return ramp(share, own * spread, own * spread + 1 - spread);
}

function ramp(value: number, from: number, to: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}
