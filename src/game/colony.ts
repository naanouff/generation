import { BALANCE, STARTING_PEOPLE } from './balance';
import { createClock, type GameSpeed, type Season } from './clock';
import { createInitialStructures } from './colonyState';
import { AGE_CLASS_DEFS, JOBS, type AgeClass, type Job, type Sex } from './model/inhabitants';
import type { Outfit } from './model/clothing';
import { startingKnowledge, type KnowledgeState } from './model/knowledge';
import type { Stocks } from './model/resources';
import type { StructureInstance } from './model/campPreset';
import type { ValleyYear } from './systems/valleyTally';
import type { ResourceNodeInstance } from './model/resourceNodes';
import { createValleyAnimals, type AnimalInstance } from './model/animals';
import { createValleyResourceNodes } from './model/valleyNodesPreset';
import type { Hunt } from './systems/hunting';
import { startColdSnapDay, type EventRuntime } from './systems/events';
import { createRng, type Rng } from './rng';

export { JOBS };
export type { AgeClass, Job, Sex };
export type { Stocks };
export type { StructureInstance };
export type { ResourceNodeInstance };
export type Outcome = 'playing' | 'lost';
export type PauseReason = 'event' | 'death' | null;
export type ColdSnapChoice = 'ration' | 'hold';
export type BuildingKind = string;

/** Health taken, by cause. */
export type HealthCause = 'hunger' | 'thirst' | 'cold' | 'heat';
export type HealthToll = Record<HealthCause, number>;

export type Person = {
  id: string;
  name: string;
  sex: Sex;
  age: AgeClass;
  /** L’année de sa naissance. Awa et Tor sont nés avant la partie. */
  bornYear: number;
  /** Le jour où il a rejoint le camp, s’il vient d’ailleurs. */
  arrivedOn?: number;
  /** Les identifiants de ses parents, ou null s’il vient d’ailleurs. */
  parents: { mother: string; father: string } | null;
  health: number;
  hunger: number;
  thirst: number;
  cold: number;
  /** La tenue qu’il porte, avec son usure, ou null s’il n’en a pas. */
  outfit: Outfit | null;
  alive: boolean;
  /** Le jour de sa mort, ou null s’il vit, ou si une ancienne partie ne l’a pas noté. */
  diedOn: number | null;
  job: Job | null;
  /** Tout ce qu’il a perdu depuis le début, même guéri : le bilan du jour s’en sert. */
  toll: HealthToll;
  /** Ce qui lui manque encore, par cause. Guérir l’efface : c’est lui qui dit de quoi il meurt. */
  wounds: HealthToll;
};

export type Assignments = Record<Job, number>;

export type ConstructionSite = {
  kind: BuildingKind;
  points: number;
  required: number;
};

export type ColdSnapState = {
  startDay: number;
  announced: boolean;
  choice: ColdSnapChoice | null;
};

export type Colony = {
  seed: number;
  rng: Rng;
  day: number;
  hour: number;
  speed: GameSpeed;
  paused: boolean;
  pauseReason: PauseReason;
  people: Person[];
  structures: StructureInstance[];
  structureSerials: Record<string, number>;
  resourceNodes: ResourceNodeInstance[];
  priorityNodeId: string | null;
  animals: AnimalInstance[];
  hunt: Hunt | null;
  /** Le compte de la vallée, par année, depuis le premier jour. */
  valley: Record<number, ValleyYear>;
  /** Le travail compté, et les savoirs qu’il a ouverts. */
  knowledge: KnowledgeState;
  /** Le jour où des gens de passage ont laissé leur sac de graines, ou null. */
  seedsOn: number | null;
  /** Les tenues du tas qui ont déjà servi. Les autres sont neuves. */
  usedOutfits: Outfit[];
  assignments: Assignments;
  coldSnap: ColdSnapState;
  events: Record<string, EventRuntime>;
  outcome: Outcome;
};

export function emptyAssignments(): Assignments {
  return Object.fromEntries(JOBS.map((job) => [job, 0])) as Assignments;
}

export function createColony(seed: number): Colony {
  const clock = createClock();
  const colony: Colony = {
    seed,
    rng: createRng(seed),
    day: clock.day,
    hour: clock.hour,
    speed: clock.speed,
    paused: clock.paused,
    pauseReason: null,
    people: STARTING_PEOPLE.map((person) =>
      createPerson({ ...person, age: 'adult', bornYear: 1 - BALANCE.childYears - BALANCE.adolescentYears, parents: null })
    ),
    structures: createInitialStructures(),
    structureSerials: {},
    resourceNodes: createValleyResourceNodes(),
    priorityNodeId: null,
    animals: createValleyAnimals(),
    hunt: null,
    valley: {},
    knowledge: startingKnowledge(),
    seedsOn: null,
    usedOutfits: [],
    assignments: emptyAssignments(),
    coldSnap: {
      startDay: 0,
      announced: false,
      choice: null,
    },
    events: {},
    outcome: 'playing',
  };
  const startDay = startColdSnapDay(colony);
  return {
    ...colony,
    coldSnap: { ...colony.coldSnap, startDay },
    events: {
      coldSnap: { startDay, announced: false, choice: null },
    },
  };
}

export function createPerson(identity: Pick<Person, 'id' | 'name' | 'sex' | 'age' | 'bornYear' | 'parents'>): Person {
  return {
    ...identity,
    health: 100,
    hunger: 0,
    thirst: 0,
    cold: 0,
    outfit: null,
    alive: true,
    diedOn: null,
    job: null,
    toll: { hunger: 0, thirst: 0, cold: 0, heat: 0 },
    wounds: { hunger: 0, thirst: 0, cold: 0, heat: 0 },
  };
}

export function livingPeople(colony: Colony): Person[] {
  return colony.people.filter((person) => person.alive);
}

export function livingWorkers(colony: Colony): Person[] {
  return livingPeople(colony).filter((person) => AGE_CLASS_DEFS[person.age].canWork);
}

export function assignedCount(colony: Colony): number {
  return JOBS.reduce((sum, job) => sum + colony.assignments[job], 0);
}

export function assignJob(colony: Colony, job: Job, count: number): Colony {
  if (colony.outcome !== 'playing') return colony;
  const workers = livingWorkers(colony);
  const others = assignedCount(colony) - colony.assignments[job];
  const nextCount = Math.max(0, Math.min(count, workers.length - others));
  const assignments = { ...colony.assignments, [job]: nextCount };
  return syncJobs({ ...colony, assignments });
}

export function changeAssignment(colony: Colony, job: Job, delta: number): Colony {
  return assignJob(colony, job, colony.assignments[job] + delta);
}

export function syncJobs(colony: Colony): Colony {
  const remaining = { ...colony.assignments };
  const workers = [...livingWorkers(colony)].sort(byYieldRank);
  const jobs = new Map<string, Job | null>();

  for (const person of colony.people) {
    jobs.set(person.id, null);
  }

  for (const job of JOBS) {
    let left = remaining[job];
    for (const worker of workers) {
      if (left <= 0) break;
      if (jobs.get(worker.id)) continue;
      jobs.set(worker.id, job);
      left -= 1;
    }
  }

  return {
    ...colony,
    people: colony.people.map((person) => ({
      ...person,
      job: person.alive ? (jobs.get(person.id) ?? null) : null,
    })),
    assignments: recountAssignments(colony.people, jobs),
  };
}

function recountAssignments(people: readonly Person[], jobs: Map<string, Job | null>): Assignments {
  const assignments = emptyAssignments();
  for (const person of people) {
    const job = jobs.get(person.id);
    if (job) assignments[job] += 1;
  }
  return assignments;
}

function byYieldRank(left: Person, right: Person): number {
  return AGE_CLASS_DEFS[right.age].workYield - AGE_CLASS_DEFS[left.age].workYield;
}

export {
  activeConstructionSite,
  addStock,
  fireLitOf,
  fireOf,
  homeAssignmentOf,
  housingPlacesOf,
  replaceStructure,
  standingCount,
  standingHousing,
  standingStructures,
  storageCapacityOf,
  storageSpaceOf,
  stocksOf,
  structureById,
  takeStock,
  unlockedWorkshopJobs,
  withConstructionSite,
  withDryerBuilt,
  withFireLit,
  withStandingHuts,
  withStocks,
} from './colonyState';
