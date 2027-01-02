import {
  daysCrossed,
  seasonForDay,
  setClockPaused,
  setClockSpeed,
  tickClock,
  workDayHours,
  workHoursBetween,
  yearOf,
} from '../clock';
import {
  changeAssignment,
  createColony,
  livingPeople,
  rotateJobs,
  stocksOf,
  syncJobs,
  type Colony,
} from '../colony';
import { advanceConstruction, cancelConstruction, startConstruction } from '../systems/buildings';
import { refreshSeasonalNodes, regrowNodes, stepHarvesting } from '../systems/harvesting';
import { returnAnimals, stepHunting } from '../systems/hunting';
import { announceDueEvents, announceHourlyEvents, applyEventChoice, openYear, pendingDilemma } from '../systems/events';
import { applyCold, applyNeedsForHours, drinkWater, tickHealth } from '../systems/needs';
import { restOvernight, tireFromWork } from '../systems/fatigue';
import { careFromWork, fallIll, keepPosts, runIllness } from '../systems/illness';
import { stepDepartures } from '../systems/departures';
import { returnOutfits, wearDownOutfits, wearOutfits } from '../systems/clothing';
import { isHuddled, settleLowFire } from '../systems/lowFire';
import { giveWorkshops } from '../systems/gifts';
import { openKnowledge } from '../systems/knowledge';
import { announceEraEnd } from '../systems/era';
import { announceMilestone } from '../systems/milestone';
import { growVegetation } from '../systems/vegetation';
import { settleVisitors } from '../systems/visitors';
import { turnOfYear } from '../systems/lineage';
import { tickOutcome } from '../systems/outcome';
import {
  burnFire,
  consumeFood,
  spoilFood,
  stepWorkshops,
} from '../systems/production';
import { assignedYield } from '../systems/production';
import { rationsIn, RESOURCE_IDS } from '../model/resources';
import { createEventQueue, type DomainEvent, type StockReason } from './events';
import { resolveModifiers } from './modifiers';
import type { GameCommand } from './system';

export type { GameCommand };

export type StepResult = {
  colony: Colony;
  events: DomainEvent[];
};

/** Une partie s’ouvre en pause : le temps ne part que quand le joueur est prêt. */
export function openColony(seed: number): Colony {
  return { ...createPlayedColony(seed), paused: true };
}

export function dispatchCommand(colony: Colony, command: GameCommand): StepResult {
  const queue = createEventQueue();
  if (command.type === 'restart') {
    return { colony: openColony(command.seed ?? nextSeed(colony.seed)), events: [] };
  }
  if (command.type === 'coldSnap') {
    return {
      colony: applyEventChoice(colony, 'coldSnap', command.choice),
      events: [],
    };
  }
  if (command.type === 'eventChoice') {
    return {
      colony: applyEventChoice(colony, command.eventId, command.choiceId),
      events: [],
    };
  }
  if (colony.outcome !== 'playing') return { colony, events: [] };
  if (command.type === 'speed') {
    if (pendingDilemma(colony)) return { colony, events: [] };
    if (command.speed === 0) return { colony: { ...colony, paused: true }, events: [] };
    return {
      colony: {
        ...colony,
        ...setClockSpeed(clockOf(colony), command.speed),
        paused: false,
        pauseReason: null,
      },
      events: [],
    };
  }
  if (command.type === 'togglePause') {
    if (pendingDilemma(colony)) return { colony, events: [] };
    const paused = !colony.paused;
    return {
      colony: {
        ...colony,
        ...setClockPaused(clockOf(colony), paused),
        paused,
        pauseReason: paused ? colony.pauseReason : null,
      },
      events: [],
    };
  }
  if (command.type === 'assign') {
    return { colony: changeAssignment(colony, command.job, command.delta), events: [] };
  }
  if (command.type === 'prioritizeNode') {
    return { colony: { ...colony, priorityNodeId: command.nodeId }, events: [] };
  }
  if (command.type === 'build') {
    const pose =
      command.x !== undefined && command.z !== undefined
        ? { x: command.x, z: command.z, yaw: command.yaw ?? 0 }
        : undefined;
    return { colony: startConstruction(colony, command.kind, pose), events: queue.events };
  }
  if (command.type === 'cancelSite') {
    return { colony: cancelConstruction(colony, command.siteId), events: [] };
  }
  return { colony, events: [] };
}

export function stepGame(colony: Colony, deltaSeconds: number): StepResult {
  const queue = createEventQueue();
  if (colony.outcome !== 'playing') return { colony, events: queue.events };

  const before = clockOf(colony);
  const after = tickClock(before, deltaSeconds);
  // À l’arrêt, la même colonie : tout ce qui la suit sait qu’il n’y a rien à refaire.
  if (after === before) return { colony, events: queue.events };
  const hours = (after.day - before.day) * 24 + (after.hour - before.hour);
  const welcomed = moveStocks(colony, (current) => settleVisitors(current, queue.emit), 'share', queue.emit);
  const settled = moveStocks(welcomed, (current) => settleLowFire(current, queue.emit), 'harvest', queue.emit);
  const workDays = workHoursBetween(before, after) / workDayHours();
  // Serrés dans la hutte, seuls ceux qui soignent ont à faire.
  const outdoorDays = isHuddled(settled) ? 0 : workDays;
  let next = applyNeedsForHours(settled, hours);
  next = moveStocks(
    next,
    (current) =>
      advanceConstruction(current, outdoorDays, assignedYield(current, 'building')),
    'harvest',
    queue.emit
  );
  next = moveStocks(
    next,
    (current) => stepHarvesting(current, outdoorDays),
    'harvest',
    queue.emit
  );
  next = moveStocks(
    next,
    (current) => stepHunting(current, outdoorDays, queue.emit),
    'hunt',
    queue.emit
  );
  next = moveStocks(
    next,
    (current) => stepWorkshops(current, outdoorDays),
    'workshop',
    queue.emit
  );
  next = careFromWork(tireFromWork(next, outdoorDays), workDays);
  next = giveWorkshops(openKnowledge(next, queue.emit), queue.emit);
  emitDeaths(colony, next, queue.emit);
  for (const site of colony.structures.filter((structure) => structure.state === 'site')) {
    const after = next.structures.find((structure) => structure.id === site.id);
    if (after?.state === 'standing') {
      queue.emit({
        type: 'buildingCompleted',
        kind: site.kind,
        day: next.day,
        hour: next.hour,
      });
    }
  }
  next = { ...next, day: after.day, hour: after.hour, speed: after.speed, paused: after.paused };
  next = pauseOnDeath(colony, next);

  const crossed = daysCrossed(before, after);
  for (let step = 0; step < crossed; step += 1) {
    const dayBefore = next;
    next = finishDay({ ...next, day: before.day + step }, queue.emit);
    emitDeaths(dayBefore, next, queue.emit);
    queue.emit({ type: 'daySettled', day: before.day + step });
    const previousSeason = seasonForDay(before.day + step);
    next = returnAnimals(regrowNodes({ ...next, day: before.day + step + 1 }));
    const season = seasonForDay(next.day);
    if (season !== previousSeason) next = refreshSeasonalNodes(next, season);
    if (yearOf(next.day) !== yearOf(before.day + step)) {
      const eve = next;
      next = pauseOnDeath(eve, turnOfYear(openYear(eve), queue.emit));
      emitDeaths(eve, next, queue.emit);
    }
    next = growVegetation(next, queue.emit);
    next = tickOutcome(next);
    next = announceDueEvents(next, queue.emit);
    if (next.outcome !== 'playing') break;
  }
  if (next.outcome === 'playing') next = announceHourlyEvents(next, queue.emit);
  announceMilestone(colony, next, queue.emit);
  announceEraEnd(colony, next, queue.emit);
  return { colony: next, events: queue.events };
}

export function resolveDay(colony: Colony): Colony {
  return finishDay(careFromWork(tireFromWork(stepWorkshops(stepHunting(stepHarvesting(applyNeedsForHours(colony, 24), 1), 1), 1), 1), 1));
}

export function createPlayedColony(seed: number): Colony {
  const queue = createEventQueue();
  return refreshSeasonalNodes(announceDueEvents(createColony(seed), queue.emit), 'lateSummer');
}

export { tickOutcome };

type Emit = (event: DomainEvent) => void;

/** Applies a rule, and tells what it did to each stock. */
function moveStocks(colony: Colony, rule: (colony: Colony) => Colony, reason: StockReason, emit: Emit): Colony {
  const next = rule(colony);
  if (next.structures === colony.structures) return next;
  const before = stocksOf(colony);
  const after = stocksOf(next);
  for (const resource of RESOURCE_IDS) {
    const amount = after[resource] - before[resource];
    if (Math.abs(amount) > 1e-9) emit({ type: 'stockMoved', resource, amount, reason, day: colony.day });
  }
  return next;
}

function finishDay(colony: Colony, emit: Emit = () => undefined): Colony {
  if (colony.outcome !== 'playing') return colony;
  const modifiers = resolveModifiers(colony);
  let next = syncJobs(colony);
  next = wearDownOutfits(next, emit);
  next = moveStocks(next, (current) => returnOutfits(current, emit), 'return', emit);
  next = moveStocks(next, (current) => wearOutfits(current, emit), 'wear', emit);
  let fireLit = false;
  next = moveStocks(
    next,
    (current) => {
      const burned = burnFire(current, modifiers.fireWoodFactor, modifiers.fireKept);
      fireLit = burned.fireLit;
      return burned.colony;
    },
    'fire',
    emit
  );
  next = moveStocks(next, consumeFood, 'meal', emit);
  next = moveStocks(next, drinkWater, 'drink', emit);
  const stored = rationsIn(stocksOf(next));
  next = moveStocks(next, spoilFood, 'spoil', emit);
  const spoiled = (stored - rationsIn(stocksOf(next))) / Math.max(1, livingPeople(next).length);
  next = applyCold(next, fireLit);
  next = runIllness(restOvernight(tickHealth(next)), emit);
  const evening = next;
  next = fallIll(next, spoiled, emit);
  const died = livingPeople(colony).length > livingPeople(next).length;
  next = stepDepartures(next, emit);
  next = keepPosts(evening, rotateJobs(next));
  if (died && next.outcome === 'playing') {
    next = { ...next, paused: true, pauseReason: 'death' };
  }
  return next;
}

function pauseOnDeath(before: Colony, next: Colony): Colony {
  if (livingPeople(next).length < livingPeople(before).length && next.outcome === 'playing') {
    return { ...next, paused: true, pauseReason: 'death' };
  }
  return next;
}

function emitDeaths(before: Colony, after: Colony, emit: Emit): void {
  for (const person of after.people) {
    const previous = before.people.find((entry) => entry.id === person.id);
    if (previous?.alive && !person.alive && person.leftOn === null) {
      emit({ type: 'personDied', personId: person.id, day: after.day, hour: after.hour });
    }
  }
}

function nextSeed(previous: number): number {
  const mixed = (Math.imul(previous, 1664525) + Date.now()) >>> 0;
  return mixed === previous ? previous + 1 : mixed;
}

function clockOf(colony: Colony) {
  return {
    day: colony.day,
    hour: colony.hour,
    speed: colony.speed,
    paused: colony.paused,
  };
}
