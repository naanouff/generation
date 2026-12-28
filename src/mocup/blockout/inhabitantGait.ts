import { LOOK_AHEAD_DISTANCE, turnToward } from './inhabitantLook';
import { lookAheadPoint, wrapAngle } from './navPath';
import { yawToward } from './inhabitantWander';

export const WALK_ALIGN_RADIANS = 0.32;
export const WALK_BLEND_SECONDS = 0.28;

export type InhabitantGaitInput = {
  position: readonly [number, number, number];
  yaw: number;
  path: ReadonlyArray<ArrayLike<number>>;
  pathIndex: number;
  speed: number;
  arrivalRadius: number;
  deltaTime: number;
  turnRate: number;
};

export type InhabitantGaitResult = {
  position: [number, number, number];
  yaw: number;
  pathIndex: number;
  translating: boolean;
};

export type WalkBlendInput = {
  speed: number;
  translating: boolean;
  deltaTime: number;
  blendSeconds: number;
  walkSpeed: number;
};

export function canWalkAlongHeading(currentYaw: number, desiredYaw: number): boolean {
  return Math.abs(wrapAngle(desiredYaw - currentYaw)) <= WALK_ALIGN_RADIANS;
}

export function headingTowardPath(
  position: ArrayLike<number>,
  path: ReadonlyArray<ArrayLike<number>>,
  pathIndex: number
): number | null {
  const target = lookAheadPoint(position, path, pathIndex, LOOK_AHEAD_DISTANCE);
  if (!target) return null;
  return yawToward(target[0] - position[0], target[2] - position[2]);
}

export function stepInhabitantGait(input: InhabitantGaitInput): InhabitantGaitResult {
  const position: [number, number, number] = [input.position[0], input.position[1], input.position[2]];
  let pathIndex = input.pathIndex;
  let yaw = input.yaw;

  while (pathIndex < input.path.length) {
    const next = input.path[pathIndex]!;
    const distance = Math.hypot(next[0] - position[0], next[2] - position[2]);
    if (distance > input.arrivalRadius) {
      const later = input.path[pathIndex + 1];
      if (!later) break;
      const laterDistance = Math.hypot(later[0] - position[0], later[2] - position[2]);
      if (laterDistance + 1e-4 >= distance) break;
    }
    pathIndex += 1;
  }

  if (pathIndex >= input.path.length) {
    return { position, yaw, pathIndex, translating: false };
  }

  const desired = headingTowardPath(position, input.path, pathIndex);
  if (desired === null) {
    return { position, yaw, pathIndex, translating: false };
  }

  yaw = turnToward(yaw, desired, input.turnRate * input.deltaTime);
  if (!canWalkAlongHeading(yaw, desired)) {
    return { position, yaw, pathIndex, translating: false };
  }

  let remaining = input.speed * input.deltaTime;
  let translating = false;
  for (let index = pathIndex; remaining > 1e-6 && index < input.path.length; index += 1) {
    const next = input.path[index]!;
    const dx = next[0] - position[0];
    const dy = next[1] - position[1];
    const dz = next[2] - position[2];
    const distance = Math.hypot(dx, dy, dz);
    if (distance > 1e-5) {
      const step = Math.min(1, remaining / distance);
      position[0] += dx * step;
      position[1] += dy * step;
      position[2] += dz * step;
      translating = true;
    }
    if (distance >= remaining) break;
    remaining -= distance;
  }
  return { position, yaw, pathIndex, translating };
}

export function stepWalkBlendSpeed(input: WalkBlendInput): number {
  const target = input.translating ? input.walkSpeed : 0;
  const maxStep = (input.walkSpeed / Math.max(input.blendSeconds, 1e-4)) * input.deltaTime;
  const delta = target - input.speed;
  if (Math.abs(delta) <= maxStep) return target;
  return input.speed + Math.sign(delta) * maxStep;
}
