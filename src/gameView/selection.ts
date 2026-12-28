import { BALANCE } from '../game/balance';
import { isWorkHour, seasonForDay } from '../game/clock';
import {
  fireLitOf,
  JOBS,
  standingHousing,
  structureById,
  type Colony,
  type Job,
} from '../game/colony';
import { feltTempC, hutIndexOf } from '../game/heat';
import { resolveModifiers } from '../game/kernel/modifiers';
import { resourceNodeDef } from '../game/model/resourceNodes';
import { structureDef } from '../game/model/structures';
import { estimateJobDailyGain, fireWoodCost } from '../game/production';
import { colonyView } from './colonyView';

export type SelectionTarget =
  | { kind: 'agent'; id: string }
  | { kind: 'hut'; index: number; id?: string }
  | { kind: 'dryer'; id: string }
  | { kind: 'warehouse'; id: string }
  | { kind: 'site'; id: string }
  | { kind: 'fire' }
  | { kind: 'post'; job: Job }
  | { kind: 'node'; id: string };

export type InspectView =
  | {
      kind: 'agent';
      id: string;
      name: string;
      age: Colony['people'][number]['age'];
      hunger: number;
      cold: number;
      health: number;
      feltTempC: number;
      job: Job | null;
      activity: string;
      openPost: Job | null;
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
      kind: 'dryer';
      id: string;
      standing: boolean;
      unlocksDrying: boolean;
      woodCost: number;
      points: number;
      canBuild: boolean;
    }
  | {
      kind: 'warehouse';
      id: string;
      standing: boolean;
      capacity: number;
      woodCost: number;
      stoneCost: number;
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
      kind: 'fire';
      lit: boolean;
      woodCost: number;
      radiusM: number;
      warmthNearC: number;
      warmthFarC: number;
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
  if (target.kind === 'dryer' || target.kind === 'warehouse' || target.kind === 'site') return target.id;
  if (target.kind === 'post') return `post:${target.job}`;
  if (target.kind === 'node') return target.id;
  return target.kind;
}

export function parseTargetId(id: string): SelectionTarget | null {
  if (id.startsWith('agent:')) return { kind: 'agent', id: id.slice(6) };
  if (id.startsWith('hut:')) {
    const index = Number(id.slice(4));
    return Number.isInteger(index) && index >= 0 ? { kind: 'hut', index, id } : { kind: 'site', id };
  }
  if (id.startsWith('dryer:') || id === 'dryer') return { kind: 'dryer', id };
  if (id.startsWith('warehouse:') || id === 'warehouse') return { kind: 'warehouse', id };
  if (id.startsWith('post:')) {
    const job = id.slice(5);
    return JOBS.includes(job as Job) ? { kind: 'post', job: job as Job } : null;
  }
  if (id.startsWith('node:')) return { kind: 'node', id };
  if (id === 'fire') return { kind: 'fire' };
  return null;
}

export function selectableTargets(colony: Colony): SelectionTarget[] {
  const targets: SelectionTarget[] = [];
  for (const person of colony.people) {
    if (agentSelectable(colony, person.id)) targets.push({ kind: 'agent', id: person.id });
  }
  standingHousing(colony).forEach((hut, index) => {
    if (hutSelectable(colony, index)) targets.push({ kind: 'hut', index, id: hut.id });
  });
  for (const structure of colony.structures) {
    if (structure.state === 'standing' && structure.kind === 'dryer') {
      targets.push({ kind: 'dryer', id: structure.id });
    }
    if (structure.state === 'standing' && structure.kind === 'warehouse') {
      targets.push({ kind: 'warehouse', id: structure.id });
    }
    if (structure.state === 'site') targets.push({ kind: 'site', id: structure.id });
  }
  targets.push({ kind: 'fire' });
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
  if (target.kind === 'hut') return inspectHut(colony, target.index);
  if (target.kind === 'dryer') return inspectDryer(colony, target.id);
  if (target.kind === 'warehouse') return inspectWarehouse(colony, target.id);
  if (target.kind === 'site') return inspectSite(colony, target.id);
  if (target.kind === 'fire') return inspectFire(colony);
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
    cold: person.cold,
    health: person.health,
    feltTempC: feltTempC(colony, person),
    job: person.job,
    activity: view?.activity ?? 'idle',
    openPost: person.job,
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

function inspectDryer(colony: Colony, id: string): InspectView | null {
  const dryer = structureById(colony, id);
  if (!dryer || dryer.kind !== 'dryer' || dryer.state !== 'standing') return null;
  const def = structureDef('dryer');
  return {
    kind: 'dryer',
    id: dryer.id,
    standing: true,
    unlocksDrying: true,
    woodCost: def?.constructible?.cost.wood ?? BALANCE.dryerWood,
    points: def?.constructible?.buildPoints ?? BALANCE.dryerPoints,
    canBuild: false,
  };
}

function inspectWarehouse(colony: Colony, id: string): InspectView | null {
  const warehouse = structureById(colony, id);
  if (!warehouse || warehouse.kind !== 'warehouse' || warehouse.state !== 'standing') return null;
  const def = structureDef('warehouse');
  return {
    kind: 'warehouse',
    id: warehouse.id,
    standing: true,
    capacity: def?.storage?.capacity ?? BALANCE.warehouseCapacity,
    woodCost: def?.constructible?.cost.wood ?? BALANCE.warehouseWood,
    stoneCost: def?.constructible?.cost.stone ?? BALANCE.warehouseStone,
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

function inspectFire(colony: Colony): InspectView {
  const modifiers = resolveModifiers(colony);
  const fire = structureById(colony, 'fire');
  const source = structureDef(fire?.kind ?? 'campfire')?.heatSource;
  return {
    kind: 'fire',
    lit: fireLitOf(colony),
    woodCost: fireWoodCost(seasonForDay(colony.day), false) * modifiers.fireWoodFactor,
    radiusM: source?.radiusM ?? BALANCE.fireWarmthRadiusM,
    warmthNearC: source?.heatNearC ?? BALANCE.fireWarmthNearC,
    warmthFarC: source?.heatFarC ?? BALANCE.fireWarmthFarC,
  };
}

function inspectNode(colony: Colony, id: string): InspectView | null {
  const node = colony.resourceNodes.find((entry) => entry.id === id);
  if (!node) return null;
  const def = resourceNodeDef(node.kind);
  return {
    kind: 'node',
    id: node.id,
    label: def.label,
    remaining: node.remaining,
    maxAmount: def.maxAmount,
    resource: def.resource,
    hint: nodeHint(def.kind),
    canPrioritize: true,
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

function nodeHint(kind: ReturnType<typeof resourceNodeDef>['kind']): string {
  if (kind === 'berry_bush') return 'repousse chaque été';
  if (kind === 'mushroom_patch') return 'pousse d’automne';
  if (kind === 'wild_carrot') return 'arrachage';
  if (kind === 'stone_boulder' || kind === 'stone_outcrop') return 'extraction';
  return 'abattage';
}
