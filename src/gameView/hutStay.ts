import { isWorkHour } from '../game/clock';
import { CAMP } from '../mocup/layout';
import { nearestCampNavPoint } from '../mocup/blockout/valleyNavMesh';
import type { GroundPoint } from './jobPosts';

export const HUT_ARRIVAL = 1.5;

const SLEEP_RING = 2.4;
const SLEEPERS_PER_RING = 6;

/** Couchages en couronne autour du feu, assez espacés pour des corps allongés. */
export function sleepSpot(x: number, z: number, slot: number): GroundPoint {
  const ring = Math.floor(slot / SLEEPERS_PER_RING);
  const angle = ((slot + ring * 0.5) / SLEEPERS_PER_RING) * Math.PI * 2;
  const radius = SLEEP_RING * (1 + ring * 0.8);
  return nearestCampNavPoint(x + Math.cos(angle) * radius, z + Math.sin(angle) * radius);
}

export type NightStay = {
  visible: boolean;
  indoor: boolean;
  destination: GroundPoint | null;
  emerge: GroundPoint | null;
};

export function hutDoorPoint(hutIndex: number, slot = 0): GroundPoint {
  const shelter = CAMP.shelters[hutIndex] ?? CAMP.shelters[0]!;
  return hutDoorFromHome({ x: shelter.x, z: shelter.z, yaw: shelter.yaw }, slot, hutIndex);
}

export function hutDoorFromHome(
  home: { x: number; z: number; yaw: number },
  slot = 0,
  hutIndex = 0
): GroundPoint {
  const shelter = CAMP.shelters[hutIndex];
  if (shelter && shelter.x === home.x && shelter.z === home.z) {
    const length = Math.hypot(shelter.x, shelter.z) || 1;
    const dirX = shelter.x / length;
    const dirZ = shelter.z / length;
    const side = slot - 1;
    const hintX = shelter.x - dirX * 2.6 - dirZ * side * 0.9;
    const hintZ = shelter.z - dirZ * 2.6 + dirX * side * 0.9;
    return nearestCampNavPoint(hintX, hintZ);
  }
  const side = slot - 1;
  const hintX = home.x + Math.sin(home.yaw) * 2.6 + Math.cos(home.yaw) * side * 0.9;
  const hintZ = home.z + Math.cos(home.yaw) * 2.6 - Math.sin(home.yaw) * side * 0.9;
  return nearestCampNavPoint(hintX, hintZ);
}

export function nightStay(input: {
  hour: number;
  hutIndex: number | null;
  hutSlot?: number;
  x: number;
  z: number;
  indoor: boolean;
  door?: GroundPoint;
  gate?: GroundPoint;
}): NightStay {
  const slot = input.hutSlot ?? 0;
  const doorOf = (at = slot) => input.door && at === slot ? input.door : hutDoorPoint(input.hutIndex ?? 0, at);
  if (isWorkHour(input.hour)) {
    const emerge = input.indoor && input.hutIndex !== null ? doorOf() : null;
    return { visible: true, indoor: false, destination: null, emerge };
  }
  if (input.hutIndex === null) {
    return { visible: true, indoor: false, destination: null, emerge: null };
  }
  const door = doorOf();
  const gate = input.gate ?? hutDoorPoint(input.hutIndex);
  if (
    input.indoor ||
    Math.hypot(input.x - door.x, input.z - door.z) <= HUT_ARRIVAL ||
    Math.hypot(input.x - gate.x, input.z - gate.z) <= HUT_ARRIVAL
  ) {
    return { visible: false, indoor: true, destination: null, emerge: null };
  }
  return { visible: true, indoor: false, destination: door, emerge: null };
}

