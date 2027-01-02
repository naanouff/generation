import { BALANCE } from '../game/balance';
import { isWorkHour, seasonForDay, yearOf, type Season } from '../game/clock';
import {
  JOBS,
  standingHousing,
  structureById,
  type Colony,
  type Job,
  type Sex,
} from '../game/colony';
import { feltTempC, hutIndexOf } from '../game/heat';
import { resolveModifiers } from '../game/kernel/modifiers';
import { ANIMAL_DEFS } from '../game/model/animals';
import { plantStage, type PlantStage } from '../game/model/plants';
import { RESOURCE_IDS, type ResourceAmounts, type ResourceId } from '../game/model/resources';
import { nodeIsHarvestable, resourceNodeDef, type ResourceNodeInstance } from '../game/model/resourceNodes';
import { structureDef } from '../game/model/structures';
import { fireWoodCost } from '../game/production';
import { COMMON_HUT, isHuddled, lowFireOf } from '../game/systems/lowFire';
import { animalPose, type AnimalPose } from '../game/systems/wildlife';
import { dietLine } from './dietLabels';
import { colonyView } from './colonyView';
import { departureLines } from './departureLabels';
import { illnessLines } from './illnessLabels';
import { jobStaffing, type JobStaffing } from './jobStaffing';
import { landRadius } from './landRing';
import { familyLines } from './peopleLabels';
import { fieldHint } from './seedLabels';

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
      sex: Sex;
      age: Colony['people'][number]['age'];
      hunger: number;
      thirst: number;
      cold: number;
      health: number;
      fatigue: number;
      /** Son mal, sa cause et qui le soigne. Vide s’il va bien. */
      illness: string[];
      /** Dans combien de jours il part, s’il y pense. */
      departure: string[];
      /** Ce que les repas du camp font à sa santé, ou null. */
      diet: string | null;
      feltTempC: number;
      outfit: Colony['people'][number]['outfit'];
      job: Job | null;
      activity: string;
      openPost: Job | null;
      family: string[];
    }
  | {
      kind: 'animal';
      id: string;
      label: string;
      gait: AnimalPose['gait'];
      meat: number;
      hides: number;
      escapes: number;
      /** Avancement de la piste, de 0 à 1, si les chasseurs suivent cette bête. */
      trackedShare: number | null;
    }
  | {
      kind: 'hut';
      index: number;
      /** L’année où l’on s’est serré dans la grande hutte, ou null pour une hutte où l’on dort. */
      sharedIn: number | null;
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
      /** Sur une terre défrichée : ce qui manque au premier champ. */
      land?: string;
      id: string;
      building: string;
      /** Ce que l’ouvrage garde, du plus au moins gros, et ce qu’il peut garder. */
      storage: { capacity: number | null; kept: ReadonlyArray<{ resource: ResourceId; amount: number }> } | null;
      /** Le métier de l’atelier, partagé par tous les ateliers du même genre. */
      staffing: JobStaffing | null;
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
      /** Les rations que le chantier mange à mesure qu’il avance. */
      rationsReserved: number;
      canCancel: boolean;
    }
  | ({ kind: 'post' } & JobStaffing)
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
    if (isSelectableBuilding(structure) && !isCovered(colony, structure)) targets.push({ kind: 'building', id: structure.id });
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
  if ((!isWorkHour(colony.hour) || isHuddled(colony)) && hutIndexOf(colony, person) !== null) return false;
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
    sex: person.sex,
    age: person.age,
    hunger: person.hunger,
    thirst: person.thirst,
    cold: person.cold,
    health: person.health,
    fatigue: person.fatigue,
    illness: illnessLines(colony, person),
    departure: departureLines(person),
    diet: dietLine(colony),
    feltTempC: feltTempC(colony, person),
    outfit: person.outfit,
    job: person.job,
    activity: view?.activity ?? 'idle',
    openPost: person.job,
    family: familyLines(colony.people, person),
  };
}

function inspectAnimal(colony: Colony, id: string): InspectView | null {
  const animal = colony.animals.find((entry) => entry.id === id);
  const pose = animal && animalPose(colony, animal);
  if (!animal || !pose) return null;
  const { label, meat, hides } = ANIMAL_DEFS[animal.kind];
  return {
    kind: 'animal',
    id,
    label,
    gait: pose.gait,
    meat,
    hides,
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
    sharedIn: hut?.kind === COMMON_HUT ? yearOf(lowFireOf(colony)?.day ?? colony.day) : null,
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

/** Une terre sous son champ : on clique sur le champ. */
function isCovered(colony: Colony, { kind }: Colony['structures'][number]): boolean {
  return colony.structures.some((other) => structureDef(other.kind)?.constructible?.on === kind);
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
    ...(landRadius(structure.kind) > 0 && { land: fieldHint(colony) }),
    storage: def.storage ? { capacity: def.storage.capacity, kept: keptIn(structure.stored) } : null,
    staffing: def.workshop ? jobStaffing(colony, def.workshop.job) : null,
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

/** Moins d’un dixième ne se lit pas : autant ne rien en dire. */
function keptIn(stored: Partial<ResourceAmounts> = {}): Array<{ resource: ResourceId; amount: number }> {
  return RESOURCE_IDS.map((resource) => ({ resource, amount: stored[resource] ?? 0 }))
    .filter(({ amount }) => amount >= 0.05)
    .sort((left, right) => right.amount - left.amount);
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
    rationsReserved: def?.constructible?.rations ?? 0,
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
    canPrioritize: node.kind !== 'stump' && (plantStage(node) !== 'shoot' || nodeIsHarvestable(node, season)),
  };
}

function inspectPost(colony: Colony, job: Job): InspectView {
  return { kind: 'post', ...jobStaffing(colony, job) };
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
  if (kind === 'stump') return node.farBank ? 'Abattu l’hiver où le feu baissait. Rien n’y repousse.' : 'Abattu pour ouvrir la terre. Elle s’arrachera en semant.';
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
