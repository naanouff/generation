import { BODY_TURN_RATE } from './blockout/inhabitantLook';

export const NAV_WALK_SPEED = 1.3;
export const NAV_COMMUTE_FACTOR = 1.85;
export const NAV_STROLL_FACTOR = 0.8;
export const NAV_INJURED_FACTOR = 0.65;
export const NAV_ARRIVAL_RADIUS = 0.18;

export function navWalkSpeed(gameSpeed: number, paused = false): number {
  if (paused) return 0;
  return NAV_WALK_SPEED * Math.max(1, gameSpeed);
}

/** On trotte vers son poste, on flâne au camp, et un blessé traîne le pas. */
export function navGaitFactor(input: { commuting: boolean; injured: boolean }): number {
  return (input.commuting ? NAV_COMMUTE_FACTOR : NAV_STROLL_FACTOR) * (input.injured ? NAV_INJURED_FACTOR : 1);
}

export function navTurnRate(walkSpeed: number): number {
  if (walkSpeed <= 0) return 0;
  return BODY_TURN_RATE * (walkSpeed / NAV_WALK_SPEED);
}

export function navAnimDelta(deltaTime: number, pace: number, paused = false): number {
  if (paused) return 0;
  return deltaTime * Math.max(1, pace);
}
