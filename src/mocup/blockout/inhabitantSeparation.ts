import { CAMP_AGENT_RADIUS } from './valleyNavMesh';

export const AGENT_SEPARATION = CAMP_AGENT_RADIUS * 2;
const SEPARATION_PASSES = 4;
const SLIDE_DIRECTIONS = 8;

export type InhabitantPoint = {
  x: number;
  z: number;
};

export type InhabitantWalkable = (x: number, z: number) => boolean;

export function separateInhabitantPositions(
  positions: readonly InhabitantPoint[],
  minDistance = AGENT_SEPARATION,
  isWalkable?: InhabitantWalkable
): InhabitantPoint[] {
  const next = positions.map((point) => ({ x: point.x, z: point.z }));

  for (let pass = 0; pass < SEPARATION_PASSES; pass += 1) {
    for (let i = 0; i < next.length; i += 1) {
      for (let j = i + 1; j < next.length; j += 1) {
        separatePair(next[i]!, next[j]!, minDistance, isWalkable);
      }
    }
  }

  return next;
}

function separatePair(
  a: InhabitantPoint,
  b: InhabitantPoint,
  minDistance: number,
  isWalkable?: InhabitantWalkable
): void {
  if (pairDistance(a, b) >= minDistance) return;

  const axis = separationAxis(a, b);
  tryPush(a, b, axis.nx, axis.nz, minDistance, isWalkable);
  if (pairDistance(a, b) >= minDistance) return;

  tryPush(a, b, -axis.nz, axis.nx, minDistance, isWalkable);
  if (pairDistance(a, b) >= minDistance) return;

  for (let index = 0; index < SLIDE_DIRECTIONS; index += 1) {
    const yaw = (index / SLIDE_DIRECTIONS) * Math.PI * 2;
    tryPush(a, b, Math.cos(yaw), Math.sin(yaw), minDistance, isWalkable);
    if (pairDistance(a, b) >= minDistance) return;
  }
}

function tryPush(
  a: InhabitantPoint,
  b: InhabitantPoint,
  nx: number,
  nz: number,
  minDistance: number,
  isWalkable?: InhabitantWalkable
): void {
  const distance = pairDistance(a, b);
  if (distance >= minDistance) return;

  const overlap = minDistance - distance;
  const half = overlap * 0.5;
  const aHalf = { x: a.x - nx * half, z: a.z - nz * half };
  const bHalf = { x: b.x + nx * half, z: b.z + nz * half };
  const aHalfOk = canStand(aHalf, isWalkable);
  const bHalfOk = canStand(bHalf, isWalkable);

  if (aHalfOk && bHalfOk) {
    moveTo(a, aHalf);
    moveTo(b, bHalf);
    return;
  }

  const aFull = { x: a.x - nx * overlap, z: a.z - nz * overlap };
  const bFull = { x: b.x + nx * overlap, z: b.z + nz * overlap };
  if (!aHalfOk && canStand(bFull, isWalkable)) {
    moveTo(b, bFull);
    return;
  }
  if (!bHalfOk && canStand(aFull, isWalkable)) {
    moveTo(a, aFull);
    return;
  }
  if (aHalfOk) moveTo(a, aHalf);
  if (bHalfOk) moveTo(b, bHalf);
}

function separationAxis(a: InhabitantPoint, b: InhabitantPoint): { nx: number; nz: number } {
  let dx = b.x - a.x;
  let dz = b.z - a.z;
  let distance = Math.hypot(dx, dz);
  if (distance < 1e-5) {
    dx = 1;
    dz = 0;
    distance = 1;
  }
  return { nx: dx / distance, nz: dz / distance };
}

function pairDistance(a: InhabitantPoint, b: InhabitantPoint): number {
  return Math.hypot(b.x - a.x, b.z - a.z);
}

function canStand(point: InhabitantPoint, isWalkable?: InhabitantWalkable): boolean {
  return !isWalkable || isWalkable(point.x, point.z);
}

function moveTo(point: InhabitantPoint, next: InhabitantPoint): void {
  point.x = next.x;
  point.z = next.z;
}
