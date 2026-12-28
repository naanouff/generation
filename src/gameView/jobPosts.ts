import type { Job } from '../game/colony';
import { CAMP_POINTS } from '../game/model/campPreset';
import { nearestCampNavPoint } from '../mocup/blockout/valleyNavMesh';

export type GroundPoint = { x: number; z: number };

export function jobPostPoint(job: Job): GroundPoint {
  const hint = CAMP_POINTS.posts[job];
  return nearestCampNavPoint(hint.x, hint.z);
}
