import { BALANCE } from '../game/balance';
import { isWorkHour } from '../game/clock';
import { CAMP } from '../mocup/layout';
import { nearestCampNavPoint } from '../mocup/blockout/valleyNavMesh';
import type { GroundPoint } from './jobPosts';

/** Écart toléré au couloir qui mène de la porte au cœur de la hutte. */
const DOORWAY_HALF_WIDTH = 0.4;
/** Les parois cachent le corps à partir d’ici : on peut le faire disparaître. */
const INSIDE_RADIUS = 1.5;
/** Les places se rangent de part et d’autre de la porte ; celle-ci est dans l’axe. */
const DOOR_SLOT = 1;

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
  /** Passe la porte : on quitte le sol praticable pour entrer dans la hutte. */
  crossing: boolean;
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
  /** Il reste à l’abri, même en plein jour. */
  sheltered?: boolean;
  home?: { x: number; z: number; yaw: number };
}): NightStay {
  const outside = { visible: true, indoor: false, destination: null, crossing: false, emerge: null };
  if (input.hutIndex === null) return outside;
  const home = input.home ?? CAMP.shelters[input.hutIndex] ?? CAMP.shelters[0]!;
  if (isWorkHour(input.hour) && !input.sheltered) {
    return input.indoor ? { ...outside, emerge: hutDoorFromHome(home, input.hutSlot, input.hutIndex) } : outside;
  }
  // La règle du jeu les tient au chaud chez eux toute la nuit : passé minuit, l’image la rejoint,
  // même pour un retardataire ou une partie rouverte en pleine nuit.
  const afterMidnight = input.hour < BALANCE.workStartHour;
  if (input.indoor || afterMidnight || Math.hypot(input.x - home.x, input.z - home.z) <= INSIDE_RADIUS) {
    return { ...outside, visible: false, indoor: true };
  }
  const door = hutDoorFromHome(home, DOOR_SLOT, input.hutIndex);
  if (distanceToSegment(input, door, home) <= DOORWAY_HALF_WIDTH) {
    return { ...outside, destination: { x: home.x, z: home.z }, crossing: true };
  }
  return { ...outside, destination: door };
}

function distanceToSegment(point: GroundPoint, from: GroundPoint, to: GroundPoint): number {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const along = ((point.x - from.x) * dx + (point.z - from.z) * dz) / (dx * dx + dz * dz || 1);
  const t = Math.min(1, Math.max(0, along));
  return Math.hypot(point.x - from.x - dx * t, point.z - from.z - dz * t);
}
