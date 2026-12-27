import { seasonForDay, type Season } from '../game/clock';
import { JOBS, livingPeople, livingWorkers, type Colony, type Job } from '../game/colony';
import { outdoorTempC } from '../game/climate';
import { feltTempC } from '../game/heat';
import { resolveModifiers } from '../game/kernel/modifiers';
import { BUILDING_DEFS, canStartConstruction } from '../game/systems/buildings';
import { pendingDilemma } from '../game/systems/events';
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
  cold: number;
  health: number;
  feltTempC: number;
};

export type HudBuildingView = {
  kind: string;
  woodCost: number;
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
  stocks: Colony['stocks'];
  jobs: HudJobView[];
  people: HudPersonView[];
  buildings: HudBuildingView[];
  activeDilemma: HudDilemmaView | null;
  report: HudReportView | null;
};

const SEASON_LABELS: Record<Season, string> = {
  lateSummer: 'Fin d’été',
  autumn: 'Automne',
  winter: 'Hiver',
  spring: 'Printemps',
};

export function selectHudView(colony: Colony): HudView {
  const season = seasonForDay(colony.day);
  const modifiers = resolveModifiers(colony);
  const workers = livingWorkers(colony).length;
  const assigned = JOBS.reduce((sum, job) => sum + colony.assignments[job], 0);
  const dilemma = pendingDilemma(colony);

  return {
    season,
    seasonLabel: SEASON_LABELS[season],
    day: colony.day,
    hourLabel: formatHour(colony.hour),
    outdoorTempC: outdoorTempC(colony),
    paused: colony.paused,
    speed: colony.speed,
    stocks: colony.stocks,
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
      cold: person.cold,
      health: person.health,
      feltTempC: feltTempC(colony, person),
    })),
    buildings: Object.values(BUILDING_DEFS).map((def) => ({
      kind: def.kind,
      woodCost: def.wood,
      points: def.points,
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
            rations: colony.stocks.fresh + colony.stocks.dried,
            wood: colony.stocks.wood,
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
