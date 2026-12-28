import { BODY_TURN_RATE } from './blockout/inhabitantLook';

export const NAV_WALK_SPEED = 1.3;
export const NAV_COMMUTE_FACTOR = 1.85;
export const NAV_ARRIVAL_RADIUS = 0.18;

export function navWalkSpeed(gameSpeed: number, paused = false): number {
  if (paused) return 0;
  return NAV_WALK_SPEED * Math.max(1, gameSpeed);
}

export function navTurnRate(walkSpeed: number): number {
  if (walkSpeed <= 0) return 0;
  return BODY_TURN_RATE * (walkSpeed / NAV_WALK_SPEED);
}

export function navAnimDelta(deltaTime: number, pace: number, paused = false): number {
  if (paused) return 0;
  return deltaTime * Math.max(1, pace);
}
