import type { GroundPoint } from './jobPosts';

const STANDOFF_METERS = 4;
const HUNTER_SPREAD = 0.55;

/** Où se poste un chasseur : à distance de la bête, du côté du camp. */
export function hunterSpot(x: number, z: number, slot: number): GroundPoint {
  const side = slot % 2 === 0 ? 1 : -1;
  const angle = Math.atan2(-x, -z) + side * Math.ceil(slot / 2) * HUNTER_SPREAD;
  return { x: x + Math.sin(angle) * STANDOFF_METERS, z: z + Math.cos(angle) * STANDOFF_METERS };
}

/** Un archer vise par-dessus son épaule gauche : il regarde à un quart de tour de sa cible. */
export function archerFacing(spot: GroundPoint, prey: GroundPoint): GroundPoint {
  return { x: spot.x - (prey.z - spot.z), z: spot.z + (prey.x - spot.x) };
}
