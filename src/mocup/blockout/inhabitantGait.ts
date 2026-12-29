import { LOOK_AHEAD_DISTANCE, turnToward } from './inhabitantLook';
import { lookAheadPoint, wrapAngle } from './navPath';
import { yawToward } from './inhabitantWander';

export const WALK_ALIGN_RADIANS = 0.32;
/** Au-delà de cet écart de cap, on pivote sur place ; en deçà, on ralentit et on arrondit le virage. */
export const PIVOT_RADIANS = 1.2;
const START_SECONDS = 0.45;
const STOP_SECONDS = 0.25;
const BRAKE_DISTANCE = 0.9;
const LAST_STEP_SHARE = 0.35;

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
  const cornering = corneringShare(yaw, desired);
  if (cornering <= 0) {
    return { position, yaw, pathIndex, translating: false };
  }

  let remaining = input.speed * cornering * input.deltaTime;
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

function corneringShare(yaw: number, desired: number): number {
  const error = Math.abs(wrapAngle(desired - yaw));
  return Math.min(1, Math.max(0, (PIVOT_RADIANS - error) / (PIVOT_RADIANS - WALK_ALIGN_RADIANS)));
}

/** Élan suivant : on part en douceur et on freine à l’approche du but. `distance` nul quand on s’arrête. */
export function stepStride(input: { stride: number; distance: number; deltaTime: number }): number {
  if (input.distance <= 0) return Math.max(0, input.stride - input.deltaTime / STOP_SECONDS);
  const braked = Math.max(LAST_STEP_SHARE, Math.min(1, input.distance / BRAKE_DISTANCE));
  return Math.min(braked, input.stride + input.deltaTime / START_SECONDS);
}

/** Distance restante sur le chemin, comptée jusqu’à ce que le freinage n’en dépende plus. */
export function brakingDistance(
  position: ArrayLike<number>,
  path: ReadonlyArray<ArrayLike<number>>,
  pathIndex: number
): number {
  let from = position;
  let distance = 0;
  for (let index = pathIndex; index < path.length && distance < BRAKE_DISTANCE; index += 1) {
    const next = path[index]!;
    distance += Math.hypot(next[0]! - from[0]!, next[2]! - from[2]!);
    from = next;
  }
  return distance;
}
