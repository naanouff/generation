import { BALANCE } from '../balance';
import { isWorkHour, seasonForDay } from '../clock';
import type { Colony, Job, Person } from '../colony';
import { resolveModifiers } from '../kernel/modifiers';
import { outdoorTempC } from './climate';

const FIRE = { x: 0, z: 0 };
const FIRE_RALLY = { x: 1.35, z: 1.45 };
const CAMP_IDLE = { x: 1.2, z: 1.1 };
const JOB_POSTS: Record<Job, { x: number; z: number }> = {
  gathering: { x: 11.5, z: 3.2 },
  hunting: { x: 2.4, z: 12.4 },
  wood: { x: -7.8, z: 1.8 },
  drying: { x: -3.8, z: 7.4 },
  building: { x: 3.6, z: 6.8 },
};

export function fireWarmthC(distanceM: number, fireLit: boolean): number {
  if (!fireLit || distanceM > BALANCE.fireWarmthRadiusM) return 0;
  const t = Math.max(0, distanceM) / BALANCE.fireWarmthRadiusM;
  return BALANCE.fireWarmthNearC + (BALANCE.fireWarmthFarC - BALANCE.fireWarmthNearC) * t;
}

export function feltTempC(colony: Colony, person: Person): number {
  const housed = hasHutPlace(colony, person);
  const night = !isWorkHour(colony.hour);
  const indoors = housed && night;
  const hut = indoors ? BALANCE.hutWarmthC : 0;
  const fire = fireWarmthC(distanceToFire(colony, person), fireWarms(colony, indoors));
  return outdoorTempC(colony) + person.clothingWarmthC + hut + fire;
}

function fireWarms(colony: Colony, indoors: boolean): boolean {
  if (!colony.fireLit) return false;
  if (seasonForDay(colony.day) !== 'lateSummer') return true;
  if (isWorkHour(colony.hour)) return false;
  return !indoors;
}

function distanceToFire(colony: Colony, person: Person): number {
  const point =
    isWorkHour(colony.hour) && person.job
      ? JOB_POSTS[person.job]
      : isWorkHour(colony.hour)
        ? CAMP_IDLE
        : FIRE_RALLY;
  return Math.hypot(point.x - FIRE.x, point.z - FIRE.z);
}

export function hutIndexOf(colony: Colony, person: Person): number | null {
  const place = hutPlaceOf(colony, person);
  if (place === null) return null;
  return Math.floor(place / BALANCE.hutPlaces);
}

export function hutSlotOf(colony: Colony, person: Person): number {
  const place = hutPlaceOf(colony, person);
  if (place === null) return 0;
  return place % BALANCE.hutPlaces;
}

function hasHutPlace(colony: Colony, person: Person): boolean {
  return hutPlaceOf(colony, person) !== null;
}

function hutPlaceOf(colony: Colony, person: Person): number | null {
  const places = resolveModifiers(colony).housingPlaces;
  let index = 0;
  for (const other of colony.people) {
    if (!other.alive) continue;
    if (other.id === person.id) return index < places ? index : null;
    index += 1;
  }
  return null;
}
