import { BALANCE, STARTING_PEOPLE } from './balance';
import { createClock, type GameSpeed, type Season } from './clock';
import { startColdSnapDay, type EventRuntime } from './systems/events';
import { createRng, type Rng } from './rng';

export type AgeClass = (typeof STARTING_PEOPLE)[number]['age'];
export type Job = 'gathering' | 'hunting' | 'wood' | 'drying' | 'building';
export type Outcome = 'playing' | 'won' | 'lost';
export type PauseReason = 'event' | 'death' | null;
export type ColdSnapChoice = 'ration' | 'hold';
export type BuildingKind = string;

export type Person = {
  id: string;
  name: string;
  age: AgeClass;
  health: number;
  hunger: number;
  cold: number;
  clothingWarmthC: number;
  alive: boolean;
  job: Job | null;
};

export type Stocks = {
  fresh: number;
  dried: number;
  wood: number;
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
  stocks: Stocks;
  hutCount: number;
  dryerBuilt: boolean;
  site: ConstructionSite | null;
  assignments: Assignments;
  coldSnap: ColdSnapState;
  events: Record<string, EventRuntime>;
  outcome: Outcome;
  birth: boolean;
  fireLit: boolean;
};

export const JOBS: readonly Job[] = ['gathering', 'hunting', 'wood', 'drying', 'building'];

export function emptyAssignments(): Assignments {
  return { gathering: 0, hunting: 0, wood: 0, drying: 0, building: 0 };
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
    people: STARTING_PEOPLE.map((person) => ({
      id: person.id,
      name: person.name,
      age: person.age,
      health: 100,
      hunger: 0,
      cold: 0,
      clothingWarmthC: BALANCE.underwearWarmthC,
      alive: true,
      job: null,
    })),
    stocks: {
      fresh: BALANCE.startFresh,
      dried: BALANCE.startDried,
      wood: BALANCE.startWood,
    },
    hutCount: BALANCE.startHuts,
    dryerBuilt: false,
    site: null,
    assignments: emptyAssignments(),
    coldSnap: {
      startDay: 0,
      announced: false,
      choice: null,
    },
    events: {},
    outcome: 'playing',
    birth: false,
    fireLit: true,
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

export function livingPeople(colony: Colony): Person[] {
  return colony.people.filter((person) => person.alive);
}

export function livingWorkers(colony: Colony): Person[] {
  return livingPeople(colony).filter((person) => person.age !== 'child');
}

export function assignedCount(colony: Colony): number {
  return JOBS.reduce((sum, job) => sum + colony.assignments[job], 0);
}

export function seasonOf(colony: Colony): Season {
  if (colony.day <= BALANCE.lateSummerDays) return 'lateSummer';
  if (colony.day <= BALANCE.lateSummerDays + BALANCE.autumnDays) return 'autumn';
  if (colony.day < BALANCE.springDay) return 'winter';
  return 'spring';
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
  return ageRank(left.age) - ageRank(right.age);
}

function ageRank(age: AgeClass): number {
  if (age === 'adult') return 0;
  if (age === 'adolescent') return 1;
  return 2;
}
