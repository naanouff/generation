import { seasonForDay, type Season } from '../game/clock';
import {
  JOBS,
  stocksOf,
  storageCapacityOf,
  type Colony,
  type Job,
} from '../game/colony';
import { outdoorTempC } from '../game/climate';
import { feltTempC } from '../game/heat';
import { resolveModifiers } from '../game/kernel/modifiers';
import { KNOWLEDGE_DEFS, type Craft, type KnowledgeId } from '../game/model/knowledge';
import { FOOD_IDS, rationsIn, RESOURCE_IDS, type Stocks } from '../game/model/resources';
import { isConstructibleArchetype, STRUCTURE_DEFS, type ConstructibleArchetype } from '../game/model/structures';
import { canStartConstruction } from '../game/systems/buildings';
import { pendingDilemma } from '../game/systems/events';
import { knows } from '../game/systems/knowledge';
import { buildCategoryOf, type BuildCategory } from '../gameView/buildCategories';
import { ending, type Ending } from '../gameView/ending';
import { freeWorkerCount, jobStaffing, type JobStaffing } from '../gameView/jobStaffing';
import { CRAFT_LABELS, KNOWLEDGE_LABELS } from '../gameView/knowledgeLabels';
import { seasonAndYear } from '../gameView/seasonLabels';

export type HudPersonView = {
  id: string;
  name: string;
  sex: Colony['people'][number]['sex'];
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
  obstacle: 'built' | 'cost' | null;
};

export type HudKnowledgeView = {
  id: KnowledgeId;
  name: string;
  icon: string;
  gain: string;
  opened: boolean;
  steps: Array<{ label: string; done: number; needed: number }>;
};

export type HudDilemmaView = {
  eventId: string;
  text: string;
  choices: Array<{ choiceId: string; label: string }>;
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
  knowledge: HudKnowledgeView[];
  ending: Ending | null;
};

export function selectHudView(colony: Colony): HudView {
  const season = seasonForDay(colony.day);
  const modifiers = resolveModifiers(colony);
  const dilemma = pendingDilemma(colony);
  const stocks = stocksOf(colony);

  return {
    season,
    seasonLabel: seasonAndYear(colony.day),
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
      sex: person.sex,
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
    knowledge: Object.values(KNOWLEDGE_DEFS).map(({ id, needs }) => ({
      id,
      ...KNOWLEDGE_LABELS[id],
      opened: knows(colony, id),
      steps: (Object.entries(needs) as Array<[Craft, number]>).map(([craft, needed]) => ({
        label: CRAFT_LABELS[craft],
        done: Math.min(needed, Math.floor(colony.knowledge.work[craft])),
        needed,
      })),
    })),
    ending: ending(colony),
  };
}

function buildingView(colony: Colony, def: ConstructibleArchetype, stocks: Stocks): HudBuildingView {
  const { cost, buildPoints } = def.constructible;
  const woodCost = cost.wood ?? 0;
  const stoneCost = cost.stone ?? 0;
  const lacksWood = stocks.wood < woodCost;
  const lacksStone = stocks.stone < stoneCost;
  let obstacle: HudBuildingView['obstacle'] = null;
  if (!canStartConstruction(colony, def.kind)) obstacle = lacksWood || lacksStone ? 'cost' : 'built';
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
