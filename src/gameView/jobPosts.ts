import type { Job } from '../game/colony';
import { CAMP_POINTS } from '../game/model/campPreset';
import { nearestCampNavPoint } from '../mocup/blockout/valleyNavMesh';

export type GroundPoint = { x: number; z: number };

export const DRYER_SITE: GroundPoint = CAMP_POINTS.dryer;
export const FIRE_RALLY: GroundPoint = { x: 1.35, z: 1.45 };

export function fireRallyPoint(): GroundPoint {
  return nearestCampNavPoint(FIRE_RALLY.x, FIRE_RALLY.z);
}

export function jobPostPoint(job: Job): GroundPoint {
  const hint = CAMP_POINTS.posts[job];
  return nearestCampNavPoint(hint.x, hint.z);
}

export function hutSitePoint(): GroundPoint {
  const shelter = CAMP_POINTS.huts[2]!;
  return nearestCampNavPoint(shelter.x + 1.6, shelter.z + 1.2);
}

export function dryerSitePoint(): GroundPoint {
  return nearestCampNavPoint(DRYER_SITE.x, DRYER_SITE.z);
}
