import type { Job } from '../game/colony';
import { CAMP } from '../mocup/layout';
import { isCampWalkable } from '../mocup/blockout/valleyNavMesh';

export type GroundPoint = { x: number; z: number };

const POST_HINTS: Record<Job, GroundPoint> = {
  gathering: { x: 11.5, z: 3.2 },
  hunting: { x: 2.4, z: 12.4 },
  wood: { x: -12.2, z: 1.6 },
  drying: { x: -3.8, z: 7.4 },
  building: { x: 3.6, z: 6.8 },
};

export const DRYER_SITE: GroundPoint = { x: -2.2, z: 6.1 };
export const FIRE_RALLY: GroundPoint = { x: 1.35, z: 1.45 };

export function fireRallyPoint(): GroundPoint {
  return nearestWalkable(FIRE_RALLY.x, FIRE_RALLY.z);
}

export function jobPostPoint(job: Job): GroundPoint {
  const hint = POST_HINTS[job];
  return nearestWalkable(hint.x, hint.z);
}

export function hutSitePoint(): GroundPoint {
  const shelter = CAMP.shelters[2]!;
  return nearestWalkable(shelter.x + 1.6, shelter.z + 1.2);
}

export function dryerSitePoint(): GroundPoint {
  return nearestWalkable(DRYER_SITE.x, DRYER_SITE.z);
}

function nearestWalkable(x: number, z: number): GroundPoint {
  if (isCampWalkable(x, z)) return { x, z };
  for (let radius = 0.25; radius <= 4; radius += 0.25) {
    for (let step = 0; step < 16; step += 1) {
      const angle = (step / 16) * Math.PI * 2;
      const nx = x + Math.cos(angle) * radius;
      const nz = z + Math.sin(angle) * radius;
      if (isCampWalkable(nx, nz)) return { x: nx, z: nz };
    }
  }
  return { x: 0, z: 2 };
}
