import { BALANCE } from '../game/balance';
import { isWorkHour, seasonForDay } from '../game/clock';
import { JOBS, type Colony, type Job } from '../game/colony';
import { feltTempC, hutIndexOf } from '../game/heat';
import { resolveModifiers } from '../game/kernel/modifiers';
import { estimateJobDailyGain, fireWoodCost } from '../game/production';
import { BUILDING_DEFS, canStartConstruction } from '../game/systems/buildings';
import { colonyView } from './colonyView';

export type SelectionTarget =
  | { kind: 'agent'; id: string }
  | { kind: 'hut'; index: 0 | 1 | 2 }
  | { kind: 'dryer' }
  | { kind: 'site' }
  | { kind: 'fire' }
  | { kind: 'post'; job: Job };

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
      index: 0 | 1 | 2;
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
      standing: boolean;
      unlocksDrying: boolean;
      woodCost: number;
      points: number;
      canBuild: boolean;
    }
  | {
      kind: 'site';
      building: string;
      progress: number;
      woodReserved: number;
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
    };

export function targetId(target: SelectionTarget): string {
  if (target.kind === 'agent') return `agent:${target.id}`;
  if (target.kind === 'hut') return `hut:${target.index}`;
  if (target.kind === 'post') return `post:${target.job}`;
  return target.kind;
}

export function parseTargetId(id: string): SelectionTarget | null {
  if (id.startsWith('agent:')) return { kind: 'agent', id: id.slice(6) };
  if (id === 'hut:0' || id === 'hut:1' || id === 'hut:2') {
    return { kind: 'hut', index: Number(id.slice(4)) as 0 | 1 | 2 };
  }
  if (id.startsWith('post:')) {
    const job = id.slice(5);
    return JOBS.includes(job as Job) ? { kind: 'post', job: job as Job } : null;
  }
  if (id === 'dryer' || id === 'site' || id === 'fire') return { kind: id };
  return null;
}

export function selectableTargets(colony: Colony): SelectionTarget[] {
  const targets: SelectionTarget[] = [];
  for (const person of colony.people) {
    if (agentSelectable(colony, person.id)) targets.push({ kind: 'agent', id: person.id });
  }
  for (const index of [0, 1, 2] as const) {
    if (hutSelectable(colony, index)) targets.push({ kind: 'hut', index });
  }
  if (dryerSelectable(colony)) targets.push({ kind: 'dryer' });
  if (colony.site) targets.push({ kind: 'site' });
  targets.push({ kind: 'fire' });
  for (const job of JOBS) targets.push({ kind: 'post', job });
  return targets;
}

export function isTargetSelectable(colony: Colony, target: SelectionTarget): boolean {
  return selectableTargets(colony).some((entry) => targetId(entry) === targetId(target));
}

export function selectInspectView(colony: Colony, target: SelectionTarget): InspectView | null {
  if (!isTargetSelectable(colony, target)) return null;
  if (target.kind === 'agent') return inspectAgent(colony, target.id);
  if (target.kind === 'hut') return inspectHut(colony, target.index);
  if (target.kind === 'dryer') return inspectDryer(colony);
  if (target.kind === 'site') return inspectSite(colony);
  if (target.kind === 'fire') return inspectFire(colony);
  return inspectPost(colony, target.job);
}

function agentSelectable(colony: Colony, id: string): boolean {
  const person = colony.people.find((entry) => entry.id === id);
  if (!person?.alive) return false;
  if (!isWorkHour(colony.hour) && hutIndexOf(colony, person) !== null) return false;
  return true;
}

function hutSelectable(colony: Colony, index: 0 | 1 | 2): boolean {
  if (index < colony.hutCount) return true;
  return index === 2 && colony.hutCount < BALANCE.maxHuts && colony.site?.kind !== 'hut';
}

function dryerSelectable(colony: Colony): boolean {
  return colony.dryerBuilt || colony.site?.kind !== 'dryer';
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

function inspectHut(colony: Colony, index: 0 | 1 | 2): InspectView {
  const def = BUILDING_DEFS.hut!;
  const standing = index < colony.hutCount;
  return {
    kind: 'hut',
    index,
    standing,
    places: BALANCE.hutPlaces,
    occupants: standing
      ? colony.people.filter((person) => person.alive && hutIndexOf(colony, person) === index).map((person) => person.name)
      : [],
    warmthC: BALANCE.hutWarmthC,
    woodCost: def.wood,
    points: def.points,
    canBuild: !standing && canStartConstruction(colony, 'hut'),
  };
}

function inspectDryer(colony: Colony): InspectView {
  const def = BUILDING_DEFS.dryer!;
  return {
    kind: 'dryer',
    standing: colony.dryerBuilt,
    unlocksDrying: colony.dryerBuilt,
    woodCost: def.wood,
    points: def.points,
    canBuild: !colony.dryerBuilt && canStartConstruction(colony, 'dryer'),
  };
}

function inspectSite(colony: Colony): InspectView | null {
  if (!colony.site) return null;
  const def = BUILDING_DEFS[colony.site.kind];
  return {
    kind: 'site',
    building: colony.site.kind,
    progress: colony.site.points / colony.site.required,
    woodReserved: def?.wood ?? 0,
  };
}

function inspectFire(colony: Colony): InspectView {
  const modifiers = resolveModifiers(colony);
  return {
    kind: 'fire',
    lit: colony.fireLit,
    woodCost: fireWoodCost(seasonForDay(colony.day), false) * modifiers.fireWoodFactor,
    radiusM: BALANCE.fireWarmthRadiusM,
    warmthNearC: BALANCE.fireWarmthNearC,
    warmthFarC: BALANCE.fireWarmthFarC,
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

