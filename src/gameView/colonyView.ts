import { isWorkHour, seasonForDay } from '../game/clock';
import {
  fireLitOf,
  fireOf,
  standingCount,
  standingHousing,
  type Colony,
  type Job,
  type Person,
} from '../game/colony';
import { hutIndexOf, hutSlotOf, jobPlace, rallyPoint } from '../game/heat';
import { resolveModifiers } from '../game/kernel/modifiers';
import { ANIMAL_DEFS, type AnimalKind } from '../game/model/animals';
import { structureDef } from '../game/model/structures';
import { isClothed } from '../game/systems/clothing';
import { knows } from '../game/systems/knowledge';
import { selectHarvestTarget } from '../game/systems/harvesting';
import { isHuddled } from '../game/systems/lowFire';
import { selectPrey } from '../game/systems/hunting';
import type { InhabitantBody, InhabitantDress } from '../mocup/layout';
import { bodyOf } from './inhabitantBody';
import type { Walker } from './roadFolk';
import { animalPose, animalStop, type AnimalPose } from '../game/systems/wildlife';

/** Le chasseur bande son arc dans les dernières heures de piste : le temps d’un tir animé. */
const AIMING_DAYS = 0.15;

/** Une éclaircie tous les quatre jours ; brume avant l’automne et l’hiver, grand beau pour le dégel. */
const BRIGHT_SPELL_DAYS = 4;

export type WeatherView = 'clear' | 'rain' | 'fog' | 'snow';

export type PersonActivity = Job | 'idle' | 'ill' | 'sleep' | 'hidden';

export type PersonIntent =
  | { kind: 'post'; job: Job; place: { x: number; z: number } }
  | { kind: 'node'; id: string }
  | { kind: 'site' }
  | { kind: 'prey'; place: { x: number; z: number }; aiming: boolean }
  | { kind: 'fire' }
  | { kind: 'hut'; hutIndex: number }
  /** En chemin. `leaving` : il disparaît une fois au bout. */
  | { kind: 'road'; place: { x: number; z: number }; leaving: boolean }
  | { kind: 'wander' };

export type PersonView = {
  id: string;
  body: InhabitantBody;
  visible: boolean;
  job: Job | null;
  hutIndex: number | null;
  hutSlot: number;
  activity: PersonActivity;
  intent: PersonIntent;
  health: number;
  dress: InhabitantDress;
  /** Arrivé aujourd’hui, il a encore sa charge de route. */
  loaded: boolean;
};

/** `goal` est la halte où la bête se rend, ou celle où elle broute déjà. */
export type AnimalView = AnimalPose & { id: string; kind: AnimalKind; goal: { x: number; z: number } };

export type ColonyView = {
  /** Tous restent dans la grande hutte, même en plein jour. */
  huddled: boolean;
  animals: AnimalView[];
  hour: number;
  weather: WeatherView;
  hutCount: number;
  fire: { x: number; z: number } | null;
  rally: { x: number; z: number };
  site: { id: string; kind: string; progress: number; x: number; z: number; yaw: number } | null;
  sites: Array<{ id: string; kind: string; progress: number; x: number; z: number; yaw: number }>;
  homes: Array<{ x: number; z: number; yaw: number }>;
  /** Le camp sait polir la pierre. */
  polishedTools: boolean;
  people: PersonView[];
};

export function colonyView(colony: Colony): ColonyView {
  const huddled = isHuddled(colony);
  const work = isWorkHour(colony.hour) && colony.outcome === 'playing' && !huddled;
  const sites = colony.structures
    .filter((structure) => structure.state === 'site')
    .map((structure) => {
      const required = structureDef(structure.kind)?.constructible?.buildPoints ?? 0;
      return {
        id: structure.id,
        kind: structure.kind,
        progress: required > 0 ? (structure.buildPoints ?? 0) / required : 0,
        x: structure.position.x,
        z: structure.position.z,
        yaw: structure.yaw ?? 0,
      };
    });
  return {
    huddled,
    animals: colony.animals.flatMap((animal) => {
      const pose = animalPose(colony, animal);
      return pose ? [{ id: animal.id, kind: animal.kind, ...pose, goal: animalStop(colony, animal) }] : [];
    }),
    hour: colony.hour,
    weather: weatherFor(colony),
    hutCount: standingCount(colony, 'hut'),
    fire: fireLitOf(colony) ? fireOf(colony)!.position : null,
    rally: rallyPoint(colony),
    site: sites[0] ?? null,
    sites,
    homes: standingHousing(colony).map((home) => ({
      x: home.position.x,
      z: home.position.z,
      yaw: home.yaw ?? 0,
    })),
    polishedTools: knows(colony, 'polishedStone'),
    people: colony.people.map((person) => personView(colony, person, work)),
  };
}

/** En fin d’été, la tenue de peau légère remplace la chaude. Le printemps est plus froid que l’automne. */
function dressOf(colony: Colony, person: Person): InhabitantDress {
  if (!isClothed(person)) return 'everyday';
  return seasonForDay(colony.day) === 'lateSummer' ? 'summer' : 'winter';
}

function personView(colony: Colony, person: Person, work: boolean): PersonView {
  const hutIndex = hutIndexOf(colony, person);
  const hutSlot = hutSlotOf(colony, person);
  if (!person.alive) {
    return {
      id: person.id,
      body: bodyOf(person),
      visible: false,
      job: null,
      hutIndex: null,
      hutSlot: 0,
      activity: 'hidden',
      intent: { kind: 'fire' },
      health: person.health,
      dress: dressOf(colony, person),
      loaded: false,
    };
  }
  if (!work) {
    return {
      id: person.id,
      body: bodyOf(person),
      visible: true,
      job: person.job,
      hutIndex,
      hutSlot,
      activity: 'sleep',
      intent: hutIndex === null ? { kind: 'fire' } : { kind: 'hut', hutIndex },
      health: person.health,
      dress: dressOf(colony, person),
      loaded: false,
    };
  }
  if (person.illness) {
    return {
      id: person.id,
      body: bodyOf(person),
      visible: true,
      job: null,
      hutIndex,
      hutSlot,
      activity: 'ill',
      intent: { kind: 'fire' },
      health: person.health,
      dress: dressOf(colony, person),
      loaded: false,
    };
  }
  if (person.job) {
    return {
      id: person.id,
      body: bodyOf(person),
      visible: true,
      job: person.job,
      hutIndex,
      hutSlot,
      activity: person.job,
      intent: workIntent(colony, person.job),
      health: person.health,
      dress: dressOf(colony, person),
      loaded: false,
    };
  }
  return {
    id: person.id,
    body: bodyOf(person),
    visible: true,
    loaded: person.arrivedOn === colony.day && !isClothed(person),
    job: null,
    hutIndex,
    hutSlot,
    activity: 'idle',
    intent: { kind: 'wander' },
    health: person.health,
    dress: dressOf(colony, person),
  };
}

/** Quelqu’un qui marche vers le feu, ou vers le bord de la vallée, sans être du camp. */
export function walkerView({ person, way, to }: Walker): PersonView {
  return {
    id: person.id,
    body: bodyOf(person),
    visible: true,
    job: null,
    hutIndex: null,
    hutSlot: 0,
    activity: 'idle',
    intent: { kind: 'road', place: to, leaving: way === 'leaving' },
    health: person.health,
    dress: 'everyday',
    loaded: true,
  };
}

function workIntent(colony: Colony, job: Job): PersonIntent {
  if (job === 'gathering' || job === 'wood' || job === 'stone') {
    const node = selectHarvestTarget(colony, job, seasonForDay(colony.day));
    if (node) return { kind: 'node', id: node.id };
  }
  if (job === 'hunting' && !resolveModifiers(colony).blockedJobs.has('hunting')) {
    const prey = selectPrey(colony);
    if (prey) {
      const aiming = (1 - (colony.hunt?.progress ?? 0)) * ANIMAL_DEFS[prey.kind].trackDays <= AIMING_DAYS;
      return { kind: 'prey', place: animalStop(colony, prey), aiming };
    }
  }
  if (job === 'building' && colony.structures.some((structure) => structure.state === 'site')) {
    return { kind: 'site' };
  }
  return { kind: 'post', job, place: jobPlace(colony, job) };
}

function weatherFor(colony: Colony): WeatherView {
  const override = resolveModifiers(colony).weatherOverride;
  if (override) return override;
  const { day } = colony;
  const season = seasonForDay(day);
  const lastDay = seasonForDay(day + 1) !== season;
  const brightSpell = day % BRIGHT_SPELL_DAYS === 0;
  if (season === 'winter') return lastDay || brightSpell ? 'clear' : 'snow';
  if (season === 'autumn') return lastDay ? 'fog' : brightSpell ? 'clear' : 'rain';
  return lastDay ? 'fog' : 'clear';
}
