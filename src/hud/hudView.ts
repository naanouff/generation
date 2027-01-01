import { seasonForDay, yearProgress, type Season } from '../game/clock';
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
import { AGE_CLASS_DEFS } from '../game/model/inhabitants';
import { KNOWLEDGE_DEFS, type Craft, type KnowledgeId } from '../game/model/knowledge';
import { FOOD_IDS, rationsIn, RESOURCE_IDS, type Stocks } from '../game/model/resources';
import { isConstructibleArchetype, STRUCTURE_DEFS, type ConstructibleArchetype } from '../game/model/structures';
import { constructionObstacle, type ConstructionObstacle } from '../game/systems/buildings';
import { isWearingThin } from '../game/model/clothing';
import { isClothed } from '../game/systems/clothing';
import { offeredChoices, pendingDilemma } from '../game/systems/events';
import { dietOf } from '../game/systems/diet';
import { fatigueCounts } from '../game/systems/fatigue';
import { eraIsOver } from '../game/systems/era';
import { knows } from '../game/systems/knowledge';
import { lacksWater } from '../game/systems/needs';
import { milestoneOf } from '../game/systems/milestone';
import { hasSeeds } from '../game/systems/seeds';
import { buildCategoryOf, type BuildCategory } from '../gameView/buildCategories';
import { ending, type Ending } from '../gameView/ending';
import { ERA_OVER, granaryHint, granarySteps, GRANARY_TITLE } from '../gameView/eraLabels';
import { mealsTip } from '../gameView/dietLabels';
import { restAdvice } from '../gameView/fatigueLabels';
import { leavingLabel } from '../gameView/departureLabels';
import { illnessTitle } from '../gameView/illnessLabels';
import { freeWorkerCount, jobStaffing, type JobStaffing } from '../gameView/jobStaffing';
import { CRAFT_LABELS, KNOWLEDGE_LABELS } from '../gameView/knowledgeLabels';
import { milestoneHint, milestoneStory, MILESTONE_TITLE } from '../gameView/milestoneLabels';
import { seasonAndYear } from '../gameView/seasonLabels';

export type HudPersonView = {
  id: string;
  name: string;
  sex: Colony['people'][number]['sex'];
  age: Colony['people'][number]['age'];
  alive: boolean;
  /** Il a quitté le camp : il n’est pas mort. */
  left: boolean;
  /** « Pense à partir : dans 2 jours », ou null. */
  leaving: string | null;
  job: Job | null;
  hunger: number;
  thirst: number;
  cold: number;
  health: number;
  /** Rien la première année, ni pour un enfant : la fatigue n’y compte pas. */
  fatigue: number | null;
  /** « Fièvre, encore 3 jours », ou null s’il va bien. */
  illness: string | null;
  feltTempC: number;
  clothed: boolean;
  /** Sa tenue cède dans quelques jours. */
  outfitThin: boolean;
};

export type HudBuildingView = {
  kind: string;
  category: BuildCategory;
  woodCost: number;
  stoneCost: number;
  rationCost: number;
  takesSeeds: boolean;
  points: number;
  lacksWood: boolean;
  lacksStone: boolean;
  lacksRations: boolean;
  /** Ce qui empêche de poser l’ouvrage maintenant. */
  obstacle: ConstructionObstacle | null;
};

export type HudKnowledgeView = {
  id: KnowledgeId;
  name: string;
  icon: string;
  /** Ce qu’il apporte, ou null tant qu’il est fermé : la surprise attend son ouverture. */
  gain: string | null;
  how: string;
  earned: string;
  /** Le jour où il s’est ouvert, ou null. */
  openedOn: number | null;
  steps: HudStepView[];
};

export type HudStepView = { label: string; done: number; needed: number };

export type HudMilestoneView = { title: string; story: string | null; hint: string; reached: boolean; steps: HudStepView[] };

export type HudDilemmaView = {
  eventId: string;
  text: string;
  choices: Array<{ choiceId: string; label: string; note: string | null; blocked: boolean }>;
};

export type HudView = {
  season: Season;
  seasonLabel: string;
  year: { done: number; seasonStarts: number[] };
  day: number;
  hourLabel: string;
  outdoorTempC: number;
  paused: boolean;
  speed: Colony['speed'];
  stocks: Stocks;
  waterShort: boolean;
  /** Un sac de graines attend sa terre. */
  seeds: boolean;
  capacities: Stocks;
  pantry: { units: number; capacity: number; rations: number; singleFood: boolean; mealsTip: string | null };
  jobs: JobStaffing[];
  freeWorkers: number;
  /** Quelqu’un peine et personne ne le relaie : ce qu’il faut faire, ou null. */
  restAdvice: string | null;
  people: HudPersonView[];
  buildings: HudBuildingView[];
  activeDilemma: HudDilemmaView | null;
  milestone: HudMilestoneView;
  /** La seconde condition de l’ère. */
  granary: HudMilestoneView;
  /** Ce qui se dit une fois l’ère finie, ou null. */
  eraOver: string | null;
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
    year: yearProgress(colony.day, colony.hour),
    day: colony.day,
    hourLabel: formatHour(colony.hour),
    outdoorTempC: outdoorTempC(colony),
    paused: colony.paused,
    speed: colony.speed,
    stocks,
    waterShort: lacksWater(colony),
    seeds: hasSeeds(colony),
    capacities: Object.fromEntries(
      RESOURCE_IDS.map((id) => [id, storageCapacityOf(colony, id)])
    ) as Stocks,
    pantry: {
      units: FOOD_IDS.reduce((sum, id) => sum + stocks[id], 0),
      capacity: storageCapacityOf(colony, 'dried'),
      rations: rationsIn(stocks),
      singleFood: dietOf(colony) === 'single',
      mealsTip: mealsTip(colony),
    },
    jobs: JOBS.filter((job) => modifiers.unlockedJobs.has(job)).map((job) => jobStaffing(colony, job)),
    freeWorkers: freeWorkerCount(colony),
    restAdvice: restAdvice(colony),
    people: colony.people.map((person) => ({
      id: person.id,
      name: person.name,
      sex: person.sex,
      age: person.age,
      alive: person.alive,
      left: person.leftOn !== null,
      leaving: leavingLabel(person),
      job: person.job,
      hunger: person.hunger,
      thirst: person.thirst,
      cold: person.cold,
      health: person.health,
      fatigue: fatigueCounts(colony) && AGE_CLASS_DEFS[person.age].canWork ? person.fatigue : null,
      illness: person.alive ? illnessTitle(person) : null,
      feltTempC: feltTempC(colony, person),
      clothed: isClothed(person),
      outfitThin: person.outfit !== null && isWearingThin(person.outfit),
    })),
    // Un ouvrage au savoir encore fermé n’est pas montré : le découvrir fait partie de la récompense.
    buildings: Object.values(STRUCTURE_DEFS)
      .filter(isConstructibleArchetype)
      .filter(({ constructible: { gift, fromChoice, knowledge } }) => !gift && !fromChoice && (!knowledge || knows(colony, knowledge)))
      .map((def) => buildingView(colony, def, stocks)),
    activeDilemma: dilemma
      ? {
          eventId: dilemma.id,
          text: dilemma.dilemmaText(colony),
          choices: offeredChoices(dilemma, colony).map((choice) => ({
            choiceId: choice.id,
            label: choice.label,
            note: dilemma.choiceNotes?.(colony)[choice.id] ?? null,
            blocked: dilemma.blockedChoices?.(colony).includes(choice.id) ?? false,
          })),
        }
      : null,
    milestone: milestoneView(colony),
    granary: granaryView(colony),
    eraOver: eraIsOver(colony) ? ERA_OVER : null,
    knowledge: Object.values(KNOWLEDGE_DEFS).map(({ id, needs }) => ({
      id,
      ...KNOWLEDGE_LABELS[id],
      gain: knows(colony, id) ? KNOWLEDGE_LABELS[id].gain : null,
      openedOn: colony.knowledge.opened[id] ?? null,
      steps: (Object.entries(needs) as Array<[Craft, number]>).map(([craft, needed]) => ({
        label: CRAFT_LABELS[craft],
        done: Math.min(needed, Math.floor(colony.knowledge.work[craft])),
        needed,
      })),
    })),
    ending: ending(colony),
  };
}

function milestoneView(colony: Colony): HudMilestoneView {
  const { people, peopleNeeded, heldDays, daysNeeded, reachedOn } = milestoneOf(colony);
  return {
    title: MILESTONE_TITLE,
    story: milestoneStory(colony),
    hint: milestoneHint(colony),
    reached: reachedOn !== null,
    steps: [
      { label: 'Habitants', done: Math.min(people, peopleNeeded), needed: peopleNeeded },
      { label: 'Jours tenus', done: Math.floor(heldDays), needed: daysNeeded },
    ],
  };
}

function granaryView(colony: Colony): HudMilestoneView {
  const steps = granarySteps(colony);
  return { title: GRANARY_TITLE, story: null, hint: granaryHint(colony), reached: steps.done === steps.needed, steps: [steps] };
}

function buildingView(colony: Colony, def: ConstructibleArchetype, stocks: Stocks): HudBuildingView {
  const { cost, buildPoints, rations: rationCost = 0, sows = false } = def.constructible;
  const woodCost = cost.wood ?? 0;
  const stoneCost = cost.stone ?? 0;
  const lacksWood = stocks.wood < woodCost;
  const lacksStone = stocks.stone < stoneCost;
  return {
    kind: def.kind,
    category: buildCategoryOf(def),
    woodCost,
    stoneCost,
    rationCost,
    takesSeeds: sows,
    points: buildPoints,
    lacksWood,
    lacksStone,
    lacksRations: rationsIn(stocks) < rationCost,
    obstacle: constructionObstacle(colony, def.kind),
  };
}

function formatHour(hour: number): string {
  const wrapped = ((hour % 24) + 24) % 24;
  const hours = Math.floor(wrapped);
  const minutes = Math.floor((wrapped - hours) * 60);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}
