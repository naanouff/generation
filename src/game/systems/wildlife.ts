import type { Colony } from '../colony';
import { ANIMAL_DEFS, type AnimalInstance } from '../model/animals';
import { structureDef, type WorldPoint } from '../model/structures';

/** Une bête change de place toutes les trois heures, puis broute. */
const STOP_HOURS = 3;
const WALK_SHARE = 0.4;
/** Une prise reste au sol le temps d’être vue, puis disparaît. */
const DOWN_HOURS = 3;
const STRUCTURE_MARGIN = 1.2;

export type AnimalPose = {
  x: number;
  z: number;
  yaw: number;
  gait: 'graze' | 'walk' | 'down';
};

/** Où se trouve la bête à cette heure, ou null si elle a quitté la vallée. */
export function animalPose(colony: Colony, animal: AnimalInstance): AnimalPose | null {
  const { day, hour } = colony;
  const { downed } = animal;
  if (downed) {
    const since = (day - downed.day) * 24 + hour - downed.hour;
    if (since > DOWN_HOURS) return null;
    return { x: downed.x, z: downed.z, yaw: stopOf(animal, downed.day, downed.hour).yaw, gait: 'down' };
  }
  const { from, to, yaw, share } = stopOf(animal, day, hour);
  const t = Math.min(1, share / WALK_SHARE);
  const at = clearOfStructures(colony, { x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t });
  return { ...at, yaw, gait: t < 1 ? 'walk' : 'graze' };
}

/** La halte où la bête va brouter : c’est là que le chasseur la rejoint. */
export function animalStop(colony: Colony, animal: AnimalInstance): WorldPoint {
  return clearOfStructures(colony, stopOf(animal, colony.day, colony.hour).to);
}

/** Une bête contourne ce que le camp a construit. */
function clearOfStructures(colony: Colony, point: WorldPoint): WorldPoint {
  let { x, z } = point;
  for (const { kind, position } of colony.structures) {
    const footprint = structureDef(kind)?.constructible?.footprintRadius;
    if (!footprint) continue;
    const reach = footprint + STRUCTURE_MARGIN;
    const distance = Math.hypot(x - position.x, z - position.z);
    if (distance >= reach) continue;
    const away = distance > 1e-6 ? { x: (x - position.x) / distance, z: (z - position.z) / distance } : { x: 1, z: 0 };
    x = position.x + away.x * reach;
    z = position.z + away.z * reach;
  }
  return { x, z };
}

function stopOf(animal: AnimalInstance, day: number, hour: number) {
  const slots = (day * 24 + hour) / STOP_HOURS;
  const slot = Math.floor(slots);
  const from = stopAt(animal, slot - 1);
  const to = stopAt(animal, slot);
  return { from, to, yaw: Math.atan2(to.x - from.x, to.z - from.z), share: slots - slot };
}

function stopAt(animal: AnimalInstance, slot: number): WorldPoint {
  const key = `${animal.id}:${animal.escapes}:${slot}`;
  const angle = hash(key) * Math.PI * 2;
  const radius = ANIMAL_DEFS[animal.kind].roamRadius * Math.sqrt(hash(`${key}:r`));
  return { x: animal.home.x + Math.sin(angle) * radius, z: animal.home.z + Math.cos(angle) * radius };
}

function hash(key: string): number {
  let value = 2166136261;
  for (let index = 0; index < key.length; index += 1) {
    value = Math.imul(value ^ key.charCodeAt(index), 16777619);
  }
  value = Math.imul(value ^ (value >>> 15), 0x85ebca6b);
  return ((value ^ (value >>> 13)) >>> 0) / 4294967296;
}
