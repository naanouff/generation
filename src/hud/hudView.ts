import { seasonForDay, type Season } from '../game/clock';
import {
  JOBS,
  livingPeople,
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
import { isConstructibleArchetype, STRUCTURE_DEFS, type ConstructibleArchetype } from '../game/model/structures';
import { canStartConstruction } from '../game/systems/buildings';
import { pendingDilemma } from '../game/systems/events';
import { mainHealthCause } from '../game/systems/needs';
import { buildCategoryOf, type BuildCategory } from '../gameView/buildCategories';
import { freeWorkerCount, jobStaffing, type JobStaffing } from '../gameView/jobStaffing';
import { SEASON_LABELS } from '../gameView/seasonLabels';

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
  category: BuildCategory;
  woodCost: number;
  stoneCost: number;
  points: number;
  lacksWood: boolean;
  lacksStone: boolean;
  /** Ce qui empêche de poser l’ouvrage maintenant. */
  obstacle: 'locked' | 'built' | 'cost' | null;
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
  jobs: JobStaffing[];
  freeWorkers: number;
  people: HudPersonView[];
  buildings: HudBuildingView[];
  activeDilemma: HudDilemmaView | null;
  report: HudReportView | null;
};

export function selectHudView(colony: Colony): HudView {
  const season = seasonForDay(colony.day);
  const modifiers = resolveModifiers(colony);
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
    jobs: JOBS.filter((job) => modifiers.unlockedJobs.has(job)).map((job) => jobStaffing(colony, job)),
    freeWorkers: freeWorkerCount(colony),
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
      .map((def) => buildingView(colony, def, stocks)),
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

function buildingView(colony: Colony, def: ConstructibleArchetype, stocks: Stocks): HudBuildingView {
  const { cost, buildPoints, locked } = def.constructible;
  const woodCost = cost.wood ?? 0;
  const stoneCost = cost.stone ?? 0;
  const lacksWood = stocks.wood < woodCost;
  const lacksStone = stocks.stone < stoneCost;
  let obstacle: HudBuildingView['obstacle'] = null;
  if (locked) obstacle = 'locked';
  else if (!canStartConstruction(colony, def.kind)) obstacle = lacksWood || lacksStone ? 'cost' : 'built';
  return {
    kind: def.kind,
    category: buildCategoryOf(def),
    woodCost,
    stoneCost,
    points: buildPoints,
    lacksWood,
    lacksStone,
    obstacle,
  };
}

function formatHour(hour: number): string {
  const wrapped = ((hour % 24) + 24) % 24;
  const hours = Math.floor(wrapped);
  const minutes = Math.floor((wrapped - hours) * 60);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}
