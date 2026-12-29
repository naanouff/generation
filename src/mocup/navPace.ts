import { BODY_TURN_RATE } from './blockout/inhabitantLook';

export const NAV_WALK_SPEED = 1.3;
export const NAV_COMMUTE_FACTOR = 1.85;
/** Le soir on se hâte : même du gisement le plus loin, on dort chez soi l’essentiel de la nuit. */
export const NAV_HOMEWARD_FACTOR = 3;
export const NAV_STROLL_FACTOR = 0.8;
export const NAV_INJURED_FACTOR = 0.65;
export const NAV_ARRIVAL_RADIUS = 0.18;

export function navWalkSpeed(gameSpeed: number, paused = false): number {
  if (paused) return 0;
  return NAV_WALK_SPEED * Math.max(1, gameSpeed);
}

/** On trotte vers son poste, on flâne au camp, et un blessé traîne le pas. */
export function navGaitFactor(input: { commuting: boolean; homeward?: boolean; injured: boolean }): number {
  const pace = !input.commuting ? NAV_STROLL_FACTOR : input.homeward ? NAV_HOMEWARD_FACTOR : NAV_COMMUTE_FACTOR;
  return pace * (input.injured ? NAV_INJURED_FACTOR : 1);
}

export function navTurnRate(walkSpeed: number): number {
  if (walkSpeed <= 0) return 0;
  return BODY_TURN_RATE * (walkSpeed / NAV_WALK_SPEED);
}

export function navAnimDelta(deltaTime: number, pace: number, paused = false): number {
  if (paused) return 0;
  return deltaTime * Math.max(1, pace);
}
