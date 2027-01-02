import { BALANCE } from '../balance';
import { isWorkHour, seasonForDay } from '../clock';
import {
  fireLitOf,
  fireOf,
  homeAssignmentOf,
  standingHousing,
  structureById,
  type Colony,
  type Job,
  type Person,
} from '../colony';
import { CAMP_POINTS } from '../model/campPreset';
import { structureDef } from '../model/structures';
import { outdoorTempC } from './climate';
import { withOutfitWarmth } from './clothing';
import { isHuddled } from './lowFire';

const FIRE_RALLY_OFFSET = { x: 1.35, z: 1.45 };
const CAMP_IDLE = { x: 1.2, z: 1.1 };

export function fireWarmthC(distanceM: number, fireLit: boolean): number {
  const source = structureDef('campfire')?.heatSource;
  const radiusM = source?.radiusM ?? BALANCE.fireWarmthRadiusM;
  const heatNearC = source?.heatNearC ?? BALANCE.fireWarmthNearC;
  const heatFarC = source?.heatFarC ?? BALANCE.fireWarmthFarC;
  if (!fireLit || distanceM > radiusM) return 0;
  const t = Math.max(0, distanceM) / radiusM;
  return heatNearC + (heatFarC - heatNearC) * t;
}

export function feltTempC(colony: Colony, person: Person): number {
  const home = homeAssignmentOf(colony, person.id);
  const night = !isWorkHour(colony.hour);
  const indoors = Boolean(home) && (night || isHuddled(colony));
  const housing = home ? (structureDef(home.kind)?.housing?.heatBonusC ?? 0) : 0;
  const hut = indoors ? housing : 0;
  const fire = fireWarmthAt(colony, person, fireWarms(colony, indoors));
  return withOutfitWarmth(outdoorTempC(colony) + hut + fire, person);
}

function fireWarms(colony: Colony, indoors: boolean): boolean {
  if (!fireLitOf(colony)) return false;
  const source = structureDef(fireOf(colony)?.kind ?? 'campfire')?.heatSource;
  const season = seasonForDay(colony.day);
  if (!source?.nightOnlySeasons.includes(season)) return true;
  if (isWorkHour(colony.hour)) return false;
  return !indoors;
}

function fireWarmthAt(colony: Colony, person: Person, warms: boolean): number {
  if (!warms) return 0;
  let warmth = 0;
  const point = personPoint(colony, person);
  for (const structure of colony.structures) {
    const source = structureDef(structure.kind)?.heatSource;
    if (!source || structure.state !== 'standing' || structure.lit !== true) continue;
    const distance = Math.hypot(point.x - structure.position.x, point.z - structure.position.z);
    warmth += fireWarmthFrom(source, distance);
  }
  return warmth;
}

function fireWarmthFrom(
  source: { radiusM: number; heatNearC: number; heatFarC: number },
  distanceM: number
): number {
  if (distanceM > source.radiusM) return 0;
  const t = Math.max(0, distanceM) / source.radiusM;
  return source.heatNearC + (source.heatFarC - source.heatNearC) * t;
}

function personPoint(colony: Colony, person: Person): { x: number; z: number } {
  if (person.illness || isHuddled(colony)) return rallyPoint(colony);
  if (isWorkHour(colony.hour) && person.job) return jobPlace(colony, person.job);
  if (isWorkHour(colony.hour)) return CAMP_IDLE;
  return rallyPoint(colony);
}

export function rallyPoint(colony: Colony): { x: number; z: number } {
  const fire = fireOf(colony)?.position;
  return fire ? { x: fire.x + FIRE_RALLY_OFFSET.x, z: fire.z + FIRE_RALLY_OFFSET.z } : CAMP_IDLE;
}

export function hutIndexOf(colony: Colony, person: Person): number | null {
  const home = homeAssignmentOf(colony, person.id);
  if (!home) return null;
  const homes = standingHousing(colony);
  const index = homes.findIndex((entry) => entry.id === home.id);
  return index >= 0 ? index : null;
}

export function hutSlotOf(colony: Colony, person: Person): number {
  const home = homeAssignmentOf(colony, person.id);
  if (!home) return 0;
  const capacity = structureDef(home.kind)?.housing?.capacity || BALANCE.hutPlaces;
  let occupied = 0;
  for (const other of colony.people) {
    if (!other.alive) continue;
    const assigned = homeAssignmentOf(colony, other.id);
    if (assigned?.id !== home.id) continue;
    if (other.id === person.id) return occupied % capacity;
    occupied += 1;
  }
  return 0;
}

export function jobPlace(colony: Colony, job: Job): { x: number; z: number } {
  // Les malades restent près du feu : on les soigne là.
  if (job === 'care') return rallyPoint(colony);
  const workshop = colony.structures.find((structure) => {
    const contract = structureDef(structure.kind)?.workshop;
    return structure.state === 'standing' && contract?.requiresStanding && contract.job === job;
  });
  if (workshop) return workshop.position;
  return structureById(colony, `post:${job}`)?.position ?? CAMP_POINTS.posts[job];
}
