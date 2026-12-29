import { firstDayOfYear, seasonStart, yearOf } from '../game/clock';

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

export function seasonLookAt(day: number, hour: number): SeasonLook {
  const at = day - 1 + hour / 24;
  const year = yearOf(day);
  const open = firstDayOfYear(year) - 1;
  const summer = seasonStart(year, 'lateSummer')! - 1;
  const autumn = seasonStart(year, 'autumn')! - 1;
  const winter = seasonStart(year, 'winter')! - 1;
  const nextSpring = firstDayOfYear(year + 1) - 1;
  // La première année s’ouvre en fin d’été : elle n’a rien à dégeler.
  const passed = (from: number, to: number): number => (year === 1 ? 1 : ramp(at, open + from, open + to));
  const regrown = passed(0.4, 2.4);
  const thaw = passed(-0.8, 1.6);
  const settled = ramp(at, winter - 0.5, winter + 2) * (1 - ramp(at, nextSpring - 0.8, nextSpring + 1.6));
  return {
    autumn: 1 - regrown + ramp(at, autumn - 1.5, autumn + 4),
    leaves: regrown * (1 - ramp(at, winter - 4.5, winter - 0.8)),
    bloom: regrown * (1 - ramp(at, autumn + 2, winter - 2)),
    snow: 1 - thaw + settled,
    ice: 1 - passed(0, 1) + ramp(at, winter - 0.6, winter),
    spring: year === 1 ? 0 : regrown * (1 - ramp(at, summer - 1, summer + 1.5)),
  };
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
