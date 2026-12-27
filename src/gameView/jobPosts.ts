import type { Job } from '../game/colony';
import { CAMP } from '../mocup/layout';
import { nearestCampNavPoint } from '../mocup/blockout/valleyNavMesh';

export type GroundPoint = { x: number; z: number };

const POST_HINTS: Record<Job, GroundPoint> = {
  gathering: { x: 11.5, z: 3.2 },
  hunting: { x: 2.4, z: 12.4 },
  wood: { x: -7.8, z: 1.8 },
  drying: { x: -3.8, z: 7.4 },
  building: { x: 3.6, z: 6.8 },
};

export const DRYER_SITE: GroundPoint = { x: -2.2, z: 6.1 };
export const FIRE_RALLY: GroundPoint = { x: 1.35, z: 1.45 };

export function fireRallyPoint(): GroundPoint {
  return nearestCampNavPoint(FIRE_RALLY.x, FIRE_RALLY.z);
}

export function jobPostPoint(job: Job): GroundPoint {
  const hint = POST_HINTS[job];
  return nearestCampNavPoint(hint.x, hint.z);
}

export function hutSitePoint(): GroundPoint {
  const shelter = CAMP.shelters[2]!;
  return nearestCampNavPoint(shelter.x + 1.6, shelter.z + 1.2);
}

export function dryerSitePoint(): GroundPoint {
  return nearestCampNavPoint(DRYER_SITE.x, DRYER_SITE.z);
}
