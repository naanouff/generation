import { seasonForDay, type Season } from '../game/clock';
import {
  JOBS,
  livingPeople,
  livingWorkers,
  stocksOf,
  storageCapacityOf,
  type Colony,
  type HealthCause,
  type Job,
} from '../game/colony';
import { outdoorTempC } from '../game/climate';
import { feltTempC } from '../game/heat';
import { resolveModifiers } from '../game/kernel/modifiers';
import { FOOD_IDS, rationsIn, RESOURCE_IDS, type Stocks } from '../game/model/resources';
import { isConstructibleArchetype, STRUCTURE_DEFS } from '../game/model/structures';
import { canStartConstruction } from '../game/systems/buildings';
import { pendingDilemma } from '../game/systems/events';
import { mainHealthCause } from '../game/systems/needs';
import { SEASON_LABELS } from '../gameView/seasonLabels';
import { estimateJobDailyGain } from '../game/production';

export type HudJobView = {
  id: Job;
  assigned: number;
  canIncrement: boolean;
  estimatedGain: number;
};

export type HudPersonView = {
  id: string;
  name: string;
  age: Colony['people'][number]['age'];
  alive: boolean;
  job: Job | null;
  hunger: number;
  thirst: number;
  cold: number;
  health: number;
  feltTempC: number;
};

export type HudBuildingView = {
  kind: string;
  woodCost: number;
  stoneCost: number;
  points: number;
  canBuild: boolean;
};

export type HudDilemmaView = {
  eventId: string;
  text: string;
  choices: Array<{ choiceId: string; label: string }>;
};

export type HudReportView = {
  outcome: 'won' | 'lost';
  survivors: number;
  deaths: Array<{ name: string; cause: HealthCause | null }>;
  rations: number;
  wood: number;
  birth: boolean;
};

export type HudView = {
  season: Season;
  seasonLabel: string;
  day: number;
  hourLabel: string;
  outdoorTempC: number;
  paused: boolean;
  speed: Colony['speed'];
  stocks: Stocks;
  capacities: Stocks;
  pantry: { units: number; capacity: number; rations: number };
  jobs: HudJobView[];
  people: HudPersonView[];
  buildings: HudBuildingView[];
  activeDilemma: HudDilemmaView | null;
  report: HudReportView | null;
};

export function selectHudView(colony: Colony): HudView {
  const season = seasonForDay(colony.day);
  const modifiers = resolveModifiers(colony);
  const workers = livingWorkers(colony).length;
  const assigned = JOBS.reduce((sum, job) => sum + colony.assignments[job], 0);
  const dilemma = pendingDilemma(colony);
  const stocks = stocksOf(colony);

  return {
    season,
    seasonLabel: SEASON_LABELS[season],
    day: colony.day,
    hourLabel: formatHour(colony.hour),
    outdoorTempC: outdoorTempC(colony),
    paused: colony.paused,
    speed: colony.speed,
    stocks,
    capacities: Object.fromEntries(
      RESOURCE_IDS.map((id) => [id, storageCapacityOf(colony, id)])
    ) as Stocks,
    pantry: {
      units: FOOD_IDS.reduce((sum, id) => sum + stocks[id], 0),
      capacity: storageCapacityOf(colony, 'dried'),
      rations: rationsIn(stocks),
    },
    jobs: JOBS.filter((job) => modifiers.unlockedJobs.has(job)).map((job) => ({
      id: job,
      assigned: colony.assignments[job],
      canIncrement: assigned < workers,
      estimatedGain: estimateJobDailyGain(colony, job),
    })),
    people: colony.people.map((person) => ({
      id: person.id,
      name: person.name,
      age: person.age,
      alive: person.alive,
      job: person.job,
      hunger: person.hunger,
      thirst: person.thirst,
      cold: person.cold,
      health: person.health,
      feltTempC: feltTempC(colony, person),
    })),
    buildings: Object.values(STRUCTURE_DEFS)
      .filter(isConstructibleArchetype)
      .filter((def) => !def.constructible.locked)
      .map((def) => ({
        kind: def.kind,
        woodCost: def.constructible.cost.wood ?? 0,
        stoneCost: def.constructible.cost.stone ?? 0,
        points: def.constructible.buildPoints,
        canBuild: canStartConstruction(colony, def.kind),
      })),
    activeDilemma: dilemma
      ? {
          eventId: dilemma.id,
          text: dilemma.dilemmaText(colony),
          choices: dilemma.choices.map((choice) => ({ choiceId: choice.id, label: choice.label })),
        }
      : null,
    report:
      colony.outcome === 'playing'
        ? null
        : {
            outcome: colony.outcome,
            survivors: livingPeople(colony).length,
            deaths: colony.people
              .filter((person) => !person.alive)
              .map((person) => ({ name: person.name, cause: mainHealthCause(person) })),
            rations: rationsIn(stocks),
            wood: stocks.wood,
            birth: colony.birth,
          },
  };
}

function formatHour(hour: number): string {
  const wrapped = ((hour % 24) + 24) % 24;
  const hours = Math.floor(wrapped);
  const minutes = Math.floor((wrapped - hours) * 60);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}
