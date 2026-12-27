import { isWorkHour } from '../game/clock';
import { CAMP } from '../mocup/layout';
import { nearestCampNavPoint } from '../mocup/blockout/valleyNavMesh';
import type { GroundPoint } from './jobPosts';

export const HUT_ARRIVAL = 1.5;

export type NightStay = {
  visible: boolean;
  indoor: boolean;
  destination: GroundPoint | null;
  emerge: GroundPoint | null;
};

export function hutDoorPoint(hutIndex: number, slot = 0): GroundPoint {
  const shelter = CAMP.shelters[hutIndex] ?? CAMP.shelters[0]!;
  const length = Math.hypot(shelter.x, shelter.z) || 1;
  const dirX = shelter.x / length;
  const dirZ = shelter.z / length;
  const side = slot - 1;
  const hintX = shelter.x - dirX * 2.6 - dirZ * side * 0.9;
  const hintZ = shelter.z - dirZ * 2.6 + dirX * side * 0.9;
  return nearestCampNavPoint(hintX, hintZ);
}

export function nightStay(input: {
  hour: number;
  hutIndex: number | null;
  hutSlot?: number;
  x: number;
  z: number;
  indoor: boolean;
}): NightStay {
  const slot = input.hutSlot ?? 0;
  if (isWorkHour(input.hour)) {
    const emerge = input.indoor && input.hutIndex !== null ? hutDoorPoint(input.hutIndex, slot) : null;
    return { visible: true, indoor: false, destination: null, emerge };
  }
  if (input.hutIndex === null) {
    return { visible: true, indoor: false, destination: null, emerge: null };
  }
  const door = hutDoorPoint(input.hutIndex, slot);
  const gate = hutDoorPoint(input.hutIndex);
  if (
    input.indoor ||
    Math.hypot(input.x - door.x, input.z - door.z) <= HUT_ARRIVAL ||
    Math.hypot(input.x - gate.x, input.z - gate.z) <= HUT_ARRIVAL
  ) {
    return { visible: false, indoor: true, destination: null, emerge: null };
  }
  return { visible: true, indoor: false, destination: door, emerge: null };
}

