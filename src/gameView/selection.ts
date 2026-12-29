import { BALANCE } from '../game/balance';
import { isWorkHour, seasonForDay, type Season } from '../game/clock';
import {
  JOBS,
  standingHousing,
  structureById,
  type Colony,
  type Job,
} from '../game/colony';
import { feltTempC, hutIndexOf } from '../game/heat';
import { resolveModifiers } from '../game/kernel/modifiers';
import { ANIMAL_DEFS } from '../game/model/animals';
import { plantStage, type PlantStage } from '../game/model/plants';
import { nodeIsHarvestable, resourceNodeDef, type ResourceNodeInstance } from '../game/model/resourceNodes';
import { structureDef } from '../game/model/structures';
import { estimateJobDailyGain, fireWoodCost } from '../game/production';
import { animalPose, type AnimalPose } from '../game/systems/wildlife';
import { colonyView } from './colonyView';

export type SelectionTarget =
  | { kind: 'agent'; id: string }
  | { kind: 'animal'; id: string }
  | { kind: 'hut'; index: number; id?: string }
  | { kind: 'building'; id: string }
  | { kind: 'site'; id: string }
  | { kind: 'post'; job: Job }
  | { kind: 'node'; id: string };

export type InspectView =
  | {
      kind: 'agent';
      id: string;
      name: string;
      age: Colony['people'][number]['age'];
      hunger: number;
      thirst: number;
      cold: number;
      health: number;
      feltTempC: number;
      job: Job | null;
      activity: string;
      openPost: Job | null;
    }
  | {
      kind: 'animal';
      id: string;
      label: string;
      gait: AnimalPose['gait'];
      meat: number;
      escapes: number;
      /** Avancement de la piste, de 0 à 1, si les chasseurs suivent cette bête. */
      trackedShare: number | null;
    }
  | {
      kind: 'hut';
      index: number;
      standing: boolean;
      places: number;
      occupants: string[];
      warmthC: number;
      woodCost: number;
      points: number;
      canBuild: boolean;
    }
  | {
      kind: 'building';
      id: string;
      building: string;
      storageCapacity: number | null;
      workshopJob: Job | null;
      heat: {
        lit: boolean;
        woodCost: number;
        radiusM: number;
        warmthNearC: number;
        warmthFarC: number;
      } | null;
    }
  | {
      kind: 'site';
      siteId: string;
      building: string;
      progress: number;
      woodReserved: number;
      stoneReserved: number;
      canCancel: boolean;
    }
  | {
      kind: 'post';
      job: Job;
      assigned: number;
      estimatedGain: number;
      canIncrement: boolean;
      canDecrement: boolean;
      locked: boolean;
      blocked: boolean;
    }
  | {
      kind: 'node';
      id: string;
      label: string;
      remaining: number;
      maxAmount: number;
      resource: string;
      hint: string;
      canPrioritize: boolean;
    };

export function targetId(target: SelectionTarget): string {
  if (target.kind === 'agent') return `agent:${target.id}`;
  if (target.kind === 'hut') return target.id ?? `hut:${target.index}`;
  if (target.kind === 'post') return `post:${target.job}`;
  return target.id;
}

export function selectableTargets(colony: Colony): SelectionTarget[] {
  const targets: SelectionTarget[] = [];
  for (const person of colony.people) {
    if (agentSelectable(colony, person.id)) targets.push({ kind: 'agent', id: person.id });
  }
  for (const animal of colony.animals) {
    if (animalPose(colony, animal)) targets.push({ kind: 'animal', id: animal.id });
  }
  standingHousing(colony).forEach((hut, index) => {
    if (hutSelectable(colony, index)) targets.push({ kind: 'hut', index, id: hut.id });
  });
  for (const structure of colony.structures) {
    if (isSelectableBuilding(structure)) targets.push({ kind: 'building', id: structure.id });
    if (structure.state === 'site') targets.push({ kind: 'site', id: structure.id });
  }
  for (const job of JOBS) targets.push({ kind: 'post', job });
  for (const node of colony.resourceNodes) {
    if (nodeSelectable(colony, node.id)) targets.push({ kind: 'node', id: node.id });
  }
  return targets;
}

export function isTargetSelectable(colony: Colony, target: SelectionTarget): boolean {
  return selectableTargets(colony).some(
    (entry) => entry.kind === target.kind && targetId(entry) === targetId(target)
  );
}

export function selectInspectView(colony: Colony, target: SelectionTarget): InspectView | null {
  if (!isTargetSelectable(colony, target)) return null;
  if (target.kind === 'agent') return inspectAgent(colony, target.id);
  if (target.kind === 'animal') return inspectAnimal(colony, target.id);
  if (target.kind === 'hut') return inspectHut(colony, target.index);
  if (target.kind === 'building') return inspectBuilding(colony, target.id);
  if (target.kind === 'site') return inspectSite(colony, target.id);
  if (target.kind === 'node') return inspectNode(colony, target.id);
  return inspectPost(colony, target.job);
}

function agentSelectable(colony: Colony, id: string): boolean {
  const person = colony.people.find((entry) => entry.id === id);
  if (!person?.alive) return false;
  if (!isWorkHour(colony.hour) && hutIndexOf(colony, person) !== null) return false;
  return true;
}

function hutSelectable(colony: Colony, index: number): boolean {
  return standingHousing(colony)[index]?.state === 'standing';
}

function nodeSelectable(colony: Colony, id: string): boolean {
  const node = colony.resourceNodes.find((entry) => entry.id === id);
  if (!node) return false;
  const def = resourceNodeDef(node.kind);
  if (def.regrowth !== 'none' && def.regrowth.hideWhenEmpty) {
    return node.active && node.remaining > 0;
  }
  return node.active || node.remaining > 0 || def.kind === 'berry_bush';
}

function inspectAgent(colony: Colony, id: string): InspectView | null {
  const person = colony.people.find((entry) => entry.id === id);
  if (!person) return null;
  const view = colonyView(colony).people.find((entry) => entry.id === id);
  return {
    kind: 'agent',
    id: person.id,
    name: person.name,
    age: person.age,
    hunger: person.hunger,
    thirst: person.thirst,
    cold: person.cold,
    health: person.health,
    feltTempC: feltTempC(colony, person),
    job: person.job,
    activity: view?.activity ?? 'idle',
    openPost: person.job,
  };
}

function inspectAnimal(colony: Colony, id: string): InspectView | null {
  const animal = colony.animals.find((entry) => entry.id === id);
  const pose = animal && animalPose(colony, animal);
  if (!animal || !pose) return null;
  const { label, meat } = ANIMAL_DEFS[animal.kind];
  return {
    kind: 'animal',
    id,
    label,
    gait: pose.gait,
    meat,
    escapes: animal.escapes,
    trackedShare: colony.hunt?.animalId === id ? colony.hunt.progress : null,
  };
}

function inspectHut(colony: Colony, index: number): InspectView {
  const hut = standingHousing(colony)[index];
  const def = structureDef(hut?.kind ?? 'hut');
  return {
    kind: 'hut',
    index,
    standing: true,
    places: def?.housing?.capacity ?? BALANCE.hutPlaces,
    occupants: colony.people
      .filter((person) => person.alive && hutIndexOf(colony, person) === index)
      .map((person) => person.name),
    warmthC: def?.housing?.heatBonusC ?? BALANCE.hutWarmthC,
    woodCost: def?.constructible?.cost.wood ?? BALANCE.hutWood,
    points: def?.constructible?.buildPoints ?? BALANCE.hutPoints,
    canBuild: false,
  };
}

function isSelectableBuilding(structure: Colony['structures'][number]): boolean {
  const def = structureDef(structure.kind);
  return structure.state === 'standing' && Boolean(def?.constructible) && !def?.housing;
}

function inspectBuilding(colony: Colony, id: string): InspectView | null {
  const structure = structureById(colony, id);
  if (!structure || !isSelectableBuilding(structure)) return null;
  const def = structureDef(structure.kind)!;
  const heat = def.heatSource;
  return {
    kind: 'building',
    id,
    building: structure.kind,
    storageCapacity: def.storage?.capacity ?? null,
    workshopJob: def.workshop?.job ?? null,
    heat: heat
      ? {
          lit: structure.lit === true,
          woodCost:
            fireWoodCost(seasonForDay(colony.day), false) * resolveModifiers(colony).fireWoodFactor,
          radiusM: heat.radiusM,
          warmthNearC: heat.heatNearC,
          warmthFarC: heat.heatFarC,
        }
      : null,
  };
}

function inspectSite(colony: Colony, id: string): InspectView | null {
  const site = structureById(colony, id);
  if (!site || site.state !== 'site') return null;
  const def = structureDef(site.kind);
  const required = def?.constructible?.buildPoints ?? 0;
  const points = site.buildPoints ?? 0;
  return {
    kind: 'site',
    siteId: site.id,
    building: site.kind,
    progress: required > 0 ? points / required : 0,
    woodReserved: def?.constructible?.cost.wood ?? 0,
    stoneReserved: def?.constructible?.cost.stone ?? 0,
    canCancel: true,
  };
}

function inspectNode(colony: Colony, id: string): InspectView | null {
  const node = colony.resourceNodes.find((entry) => entry.id === id);
  if (!node) return null;
  const def = resourceNodeDef(node.kind);
  const season = seasonForDay(colony.day);
  return {
    kind: 'node',
    id: node.id,
    label: nodeLabel(node),
    remaining: node.remaining,
    maxAmount: Math.round(def.maxAmount * node.growth * 10) / 10,
    resource: def.resource,
    hint: nodeHint(node, season),
    canPrioritize: plantStage(node) !== 'shoot' || nodeIsHarvestable(node, season),
  };
}

function inspectPost(colony: Colony, job: Job): InspectView {
  const modifiers = resolveModifiers(colony);
  const locked = !modifiers.unlockedJobs.has(job);
  const blocked = modifiers.blockedJobs.has(job);
  const assigned = colony.assignments[job];
  const workers = colony.people.filter((person) => person.alive && person.age !== 'child').length;
  const totalAssigned = JOBS.reduce((sum, entry) => sum + colony.assignments[entry], 0);
  return {
    kind: 'post',
    job,
    assigned,
    estimatedGain: locked || blocked ? 0 : estimateJobDailyGain(colony, job),
    canIncrement: !locked && !blocked && totalAssigned < workers,
    canDecrement: assigned > 0,
    locked,
    blocked,
  };
}

const STAGE_LABELS: Record<PlantStage, string> = {
  shoot: 'jeune pousse',
  young: 'en croissance',
  adult: '',
  dead: 'mort',
};

function nodeLabel(node: ResourceNodeInstance): string {
  const stage = plantStage(node);
  const { label } = resourceNodeDef(node.kind);
  return stage && STAGE_LABELS[stage] ? `${label}, ${STAGE_LABELS[stage]}` : label;
}

function nodeHint(node: ResourceNodeInstance, season: Season): string {
  const { kind } = node;
  const stage = plantStage(node);
  if (stage === 'dead') return kind.includes('tree') ? 'bois sec, tombera bientôt' : 'gelé';
  if (stage === 'shoot' || stage === 'young') {
    const grown = `taille ${Math.round(node.growth * 100)} %`;
    if (season === 'winter') return `${grown}, au repos l’hiver`;
    return stage === 'shoot' ? `${grown}, trop jeune pour être récolté` : grown;
  }
  if (kind === 'berry_bush') return 'repousse chaque été';
  if (kind === 'mushroom_patch') return 'pousse d’automne';
  if (kind === 'wild_carrot') return 'arrachage';
  if (kind === 'stone_boulder' || kind === 'stone_outcrop') return 'extraction';
  return 'abattage';
}
