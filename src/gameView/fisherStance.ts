import { RIVER_COURSE, RIVER_COURSE_METERS } from '../mocup/blockout/riverCourse';
import { nearestCampNavPoint } from '../mocup/blockout/valleyNavMesh';
import type { GroundPoint } from './jobPosts';

const ANGLER_SPACING = 1.6;

/** Les pêcheurs se rangent le long de la rive, de part et d’autre du poste, à la même distance de l’eau. */
export function fisherSpot(x: number, z: number, slot: number): GroundPoint {
  const from = nearestCourseIndex({ x, z });
  const side = slot % 2 === 0 ? 1 : -1;
  const meters = RIVER_COURSE_METERS[from]! + side * Math.ceil(slot / 2) * ANGLER_SPACING;
  const water = RIVER_COURSE[courseIndexAt(meters)]!;
  const post = RIVER_COURSE[from]!;
  return nearestCampNavPoint(water.x + x - post.x, water.z + z - post.z);
}

/** Le point du lit que regarde un pêcheur. */
export function waterFacing(spot: GroundPoint): GroundPoint {
  return RIVER_COURSE[nearestCourseIndex(spot)]!;
}

function nearestCourseIndex(point: GroundPoint): number {
  return indexOfLeast((index) => {
    const water = RIVER_COURSE[index]!;
    return Math.hypot(water.x - point.x, water.z - point.z);
  });
}

function courseIndexAt(meters: number): number {
  return indexOfLeast((index) => Math.abs(RIVER_COURSE_METERS[index]! - meters));
}

function indexOfLeast(distance: (index: number) => number): number {
  let best = 0;
  for (let index = 1; index < RIVER_COURSE.length; index += 1) {
    if (distance(index) < distance(best)) best = index;
  }
  return best;
}
