import { AGENT_SEPARATION, type InhabitantPoint, type InhabitantWalkable } from './inhabitantSeparation';

const SEARCH_DIRECTIONS = 8;

export function avoidInhabitantStep(
  from: InhabitantPoint,
  intended: InhabitantPoint,
  others: readonly InhabitantPoint[],
  minDistance = AGENT_SEPARATION,
  isWalkable?: InhabitantWalkable
): InhabitantPoint {
  if (isClear(intended, others, minDistance, isWalkable)) {
    return { x: intended.x, z: intended.z };
  }

  const dx = intended.x - from.x;
  const dz = intended.z - from.z;
  const step = Math.hypot(dx, dz);
  const blockedByMesh = Boolean(isWalkable && !isWalkable(intended.x, intended.z));
  if (step >= 1e-5 && !blockedByMesh) {
    const hx = dx / step;
    const hz = dz / step;
    const left = { x: -hz, z: hx };
    const nearby: InhabitantPoint[] = [
      { x: from.x + hx * step + left.x * step, z: from.z + hz * step + left.z * step },
      { x: from.x + hx * step - left.x * step, z: from.z + hz * step - left.z * step },
      { x: from.x + left.x * step, z: from.z + left.z * step },
      { x: from.x - left.x * step, z: from.z - left.z * step },
      { x: from.x - hx * step, z: from.z - hz * step },
    ];

    for (const candidate of nearby) {
      if (isClear(candidate, others, minDistance, isWalkable)) {
        return candidate;
      }
    }
  }

  return searchClearStep(from, intended, others, minDistance, Math.max(step, 0.2), isWalkable) ?? {
    x: from.x,
    z: from.z,
  };
}

function searchClearStep(
  from: InhabitantPoint,
  intended: InhabitantPoint,
  others: readonly InhabitantPoint[],
  minDistance: number,
  step: number,
  isWalkable?: InhabitantWalkable
): InhabitantPoint | null {
  const radii = [step, 0.4, minDistance];
  let best: InhabitantPoint | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const radius of radii) {
    for (let index = 0; index < SEARCH_DIRECTIONS; index += 1) {
      const yaw = (index / SEARCH_DIRECTIONS) * Math.PI * 2;
      const candidate = {
        x: from.x + Math.cos(yaw) * radius,
        z: from.z + Math.sin(yaw) * radius,
      };
      if (!isClear(candidate, others, minDistance, isWalkable)) continue;
      const score = Math.hypot(candidate.x - intended.x, candidate.z - intended.z);
      if (score >= bestScore) continue;
      bestScore = score;
      best = candidate;
    }
    if (best) return best;
  }

  return best;
}

function isClear(
  point: InhabitantPoint,
  others: readonly InhabitantPoint[],
  minDistance: number,
  isWalkable?: InhabitantWalkable
): boolean {
  if (isWalkable && !isWalkable(point.x, point.z)) return false;
  for (const other of others) {
    if (Math.hypot(other.x - point.x, other.z - point.z) < minDistance) return false;
  }
  return true;
}
