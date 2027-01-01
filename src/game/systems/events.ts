import { BALANCE } from '../balance';
import { seasonStart, yearOf } from '../clock';
import type { Colony } from '../colony';
import type { EventSink } from '../kernel/events';
import type { PartialColonyModifiers } from '../kernel/modifiers';
import { JOBS } from '../model/inhabitants';
import { rngInt, rollFor } from '../rng';
import {
  asksAboutCold,
  canFellBank,
  coldFireFactor,
  coldSnapEnd,
  coldSnapIsOn,
  isHuddled,
  lowFireDue,
  lowFireNotes,
  lowFireOf,
  lowFireText,
} from './lowFire';
import { canShareMeal, freePlaces, roomForVisitors, visitDay, visitorsOf } from './visitors';

export type EventChoiceDef = {
  id: string;
  label: string;
};

export type EventRuntime = {
  startDay: number;
  announced: boolean;
  choice: string | null;
};

export type EventDef = {
  id: string;
  choices: readonly EventChoiceDef[];
  startDay: (colony: Colony) => number;
  announceDay: (colony: Colony) => number;
  /** L’heure où la question se pose, ce jour-là. Sans elle, au lever du jour. */
  announceHour?: number;
  /** Quand le jour ne suffit pas à dire si la question se pose. */
  due?: (colony: Colony) => boolean;
  isActive: (colony: Colony) => boolean;
  contributeModifiers: (colony: Colony) => PartialColonyModifiers;
  dilemmaText: (colony: Colony) => string;
  /** Ce que chaque choix coûte et laisse, dit avant de choisir. */
  choiceNotes?: (colony: Colony) => Readonly<Record<string, string>>;
  /** Les choix que le camp ne peut pas faire maintenant. La question dit pourquoi. */
  blockedChoices?: (colony: Colony) => readonly string[];
  /** Les choix qui n’apporteraient plus rien : ils ne se proposent pas. */
  pointlessChoices?: (colony: Colony) => readonly string[];
};

export const coldSnapEvent: EventDef = {
  id: 'coldSnap',
  choices: [
    { id: 'ration', label: 'Rationner' },
    { id: 'hold', label: 'Tenir' },
  ],
  startDay: (colony) => colony.coldSnap.startDay,
  announceDay: (colony) => colony.coldSnap.startDay - 1,
  due: (colony) => colony.day === colony.coldSnap.startDay - 1 && asksAboutCold(colony),
  isActive: (colony) => coldSnapIsOn(colony),
  contributeModifiers: (colony) => {
    if (!coldSnapEvent.isActive(colony)) {
      return rationContribution(colony);
    }
    return {
      outdoorTempOffsetC: -(isFirstWinter(colony) ? BALANCE.coldSnapDropC : BALANCE.laterColdSnapDropC),
      weatherOverride: 'snow',
      fireWoodFactor: coldFireFactor(colony),
      blockedJobs: new Set(['hunting']),
      ...rationContribution(colony),
    };
  },
  dilemmaText: (colony) =>
    coldSnapEvent.isActive(colony)
      ? 'Le coup de froid est là. Rationner, ou tenir ?'
      : 'Un coup de froid arrive demain. Rationner, ou tenir ?',
};

/** Chaque été, des gens passent. Leur venue est certaine, les accueillir reste un choix. */
export const visitorsEvent: EventDef = {
  id: 'visitors',
  choices: [
    { id: 'welcome', label: 'Accueillir' },
    { id: 'share', label: 'Partager un repas' },
    { id: 'leave', label: 'Laisser partir' },
  ],
  startDay: (colony) => visitDay(colony),
  announceDay: (colony) => visitDay(colony),
  announceHour: BALANCE.visitHour,
  isActive: () => false,
  contributeModifiers: () => ({}),
  blockedChoices: (colony) => [
    ...(roomForVisitors(colony) < 1 ? ['welcome'] : []),
    ...(canShareMeal(colony) ? [] : ['share']),
  ],
  pointlessChoices: (colony) => (colony.seedsOn === null ? [] : ['share']),
  dilemmaText: (colony) => {
    const names = visitorsOf(colony).map(({ name }) => name);
    const asks = names.length > 1 ? `${names.join(' et ')} passent dans la vallée et demandent` : `${names[0]} passe dans la vallée et demande`;
    const plea = `${asks} à rester.`;
    const seeds = colony.seedsOn === null ? ` Un sac de graines est pour vous si vous accueillez, ou contre un repas de ${BALANCE.sharedMealRations} rations.` : '';
    if (freePlaces(colony) < 1) return `${plea} Vos huttes sont pleines : il faut une place libre.${seeds}`;
    if (roomForVisitors(colony) < 1) return `${plea} Il faut ${BALANCE.visitorRations} rations en réserve pour nourrir quelqu’un de plus.${seeds}`;
    return `${plea} Places libres : ${freePlaces(colony)}.${seeds}`;
  },
};

/** La crise de l’ère. Le jour où elle se pose, et la réponse, restent notés toute la partie. */
export const lowFireEvent: EventDef = {
  id: 'lowFire',
  choices: [
    { id: 'fell', label: 'Abattre les arbres de la berge' },
    { id: 'huddle', label: 'Se serrer dans une seule hutte' },
  ],
  startDay: () => 0,
  announceDay: () => 0,
  due: (colony) => lowFireDue(colony),
  isActive: (colony) => lowFireOf(colony) !== null && coldSnapIsOn(colony),
  contributeModifiers: (colony) => {
    if (!lowFireOf(colony)?.choice || !coldSnapIsOn(colony)) return {};
    if (!isHuddled(colony)) return { fireKept: true };
    return { fireKept: true, fireWoodFactor: BALANCE.huddledFireFactor, blockedJobs: JOBS.filter((job) => job !== 'care') };
  },
  blockedChoices: (colony) => (canFellBank(colony) ? [] : ['fell']),
  choiceNotes: (colony) => lowFireNotes(colony),
  dilemmaText: (colony) => lowFireText(colony),
};

const BASE_EVENT_DEFS: EventDef[] = [coldSnapEvent, visitorsEvent, lowFireEvent];

export let EVENT_DEFS: EventDef[] = [...BASE_EVENT_DEFS];

export function registerEventDef(def: EventDef): void {
  EVENT_DEFS = [...EVENT_DEFS.filter((event) => event.id !== def.id), def];
}

export function resetEventDefs(): void {
  EVENT_DEFS = [...BASE_EVENT_DEFS];
}

export function eventRuntime(colony: Colony, eventId: string): EventRuntime {
  if (eventId === 'coldSnap') {
    return {
      startDay: colony.coldSnap.startDay,
      announced: colony.coldSnap.announced,
      choice: colony.coldSnap.choice,
    };
  }
  return colony.events[eventId] ?? { startDay: 0, announced: false, choice: null };
}

export function withEventRuntime(colony: Colony, eventId: string, runtime: EventRuntime): Colony {
  const events = { ...colony.events, [eventId]: runtime };
  if (eventId !== 'coldSnap') return { ...colony, events };
  return {
    ...colony,
    events,
    coldSnap: {
      startDay: runtime.startDay,
      announced: runtime.announced,
      choice: runtime.choice === 'ration' || runtime.choice === 'hold' ? runtime.choice : null,
    },
  };
}

export function scheduleEvents(colony: Colony): Colony {
  let next = colony;
  for (const def of EVENT_DEFS) {
    const current = eventRuntime(next, def.id);
    if (current.startDay > 0) continue;
    next = withEventRuntime(next, def.id, {
      startDay: def.startDay(next),
      announced: false,
      choice: null,
    });
  }
  return next;
}

export function pendingDilemma(colony: Colony): EventDef | null {
  if (colony.outcome !== 'playing') return null;
  for (const def of EVENT_DEFS) {
    const runtime = eventRuntime(colony, def.id);
    if (runtime.announced && !runtime.choice) return def;
  }
  return null;
}

export function announceDueEvents(
  colony: Colony,
  emit: EventSink['emit']
): Colony {
  let next = rollWinter(colony);
  if (colony.day === colony.coldSnap.startDay - 1 && !colony.coldSnap.announced && !asksAboutCold(colony)) {
    emit({ type: 'coldComing', day: colony.day });
  }
  for (const def of EVENT_DEFS) next = announce(next, def, emit);
  return next;
}

/** Les questions qui attendent une heure de la journée. */
export function announceHourlyEvents(colony: Colony, emit: EventSink['emit']): Colony {
  return EVENT_DEFS.filter(({ announceHour }) => announceHour !== undefined).reduce((next, def) => announce(next, def, emit), colony);
}

function announce(colony: Colony, def: EventDef, emit: EventSink['emit']): Colony {
  const runtime = eventRuntime(colony, def.id);
  if (runtime.announced || !isDue(colony, def)) return colony;
  emit({ type: 'dilemmaAnnounced', eventId: def.id, day: colony.day });
  return {
    ...withEventRuntime(colony, def.id, { ...runtime, startDay: runtime.startDay || colony.day, announced: true }),
    paused: true,
    pauseReason: 'event',
  };
}

function isDue(colony: Colony, def: EventDef): boolean {
  if (def.due) return def.due(colony);
  const day = def.announceDay(colony);
  if (def.announceHour === undefined) return colony.day === day;
  // Un grand pas de temps peut sauter l’heure : la question se pose alors au matin suivant.
  return (colony.day === day && colony.hour >= def.announceHour) || (day > 0 && colony.day === day + 1);
}

/** Les réponses que la question propose aujourd’hui. */
export function offeredChoices(def: EventDef, colony: Colony): readonly EventChoiceDef[] {
  const pointless = def.pointlessChoices?.(colony) ?? [];
  return def.choices.filter(({ id }) => !pointless.includes(id));
}

export function applyEventChoice(colony: Colony, eventId: string, choiceId: string): Colony {
  const def = EVENT_DEFS.find((event) => event.id === eventId);
  if (!def) return colony;
  const runtime = eventRuntime(colony, eventId);
  if (!runtime.announced) return colony;
  if (!offeredChoices(def, colony).some((choice) => choice.id === choiceId)) return colony;
  if (def.blockedChoices?.(colony).includes(choiceId)) return colony;
  return {
    ...withEventRuntime(colony, eventId, { ...runtime, choice: choiceId }),
    paused: false,
    pauseReason: null,
  };
}

export function contributeEventModifiers(colony: Colony): PartialColonyModifiers {
  let outdoorTempOffsetC = 0;
  let weatherOverride: PartialColonyModifiers['weatherOverride'];
  let fireWoodFactor = 1;
  let fireKept = false;
  const blockedJobs = new Set<import('../colony').Job>();
  let rationPlan: PartialColonyModifiers['rationPlan'];

  for (const def of EVENT_DEFS) {
    const extra = def.contributeModifiers(colony);
    outdoorTempOffsetC += extra.outdoorTempOffsetC ?? 0;
    if (extra.weatherOverride) weatherOverride = extra.weatherOverride;
    if (extra.fireWoodFactor !== undefined) fireWoodFactor *= extra.fireWoodFactor;
    if (extra.fireKept) fireKept = true;
    if (extra.blockedJobs) {
      for (const job of extra.blockedJobs) blockedJobs.add(job);
    }
    if (extra.rationPlan) rationPlan = extra.rationPlan;
  }

  return { outdoorTempOffsetC, weatherOverride, fireWoodFactor, fireKept, blockedJobs, rationPlan };
}

export function startColdSnapDay(colony: Colony): number {
  return rngInt(colony.rng, BALANCE.coldSnapFirstDay, BALANCE.coldSnapLastDay).value;
}

/** Au premier jour d’une année, le coup de froid de l’hiver à venir est tiré et les questions se reposent. */
export function openYear(colony: Colony): Colony {
  return withEventRuntime(rollWinter(colony), 'visitors', { startDay: visitDay(colony), announced: false, choice: null });
}

/** Tire le coup de froid de l’année. Un froid qui déborde sur le printemps se finit d’abord. */
function rollWinter(colony: Colony): Colony {
  const year = yearOf(colony.day);
  if (yearOf(colony.coldSnap.startDay) >= year || coldSnapIsOn(colony)) return colony;
  const { laterColdSnapFirstOffset: first, laterColdSnapLastOffset: last } = BALANCE;
  const offset = first + Math.floor(rollFor(colony.seed, `coldSnap:${year}`) * (last - first + 1));
  return withEventRuntime(colony, 'coldSnap', { startDay: seasonStart(year, 'winter')! + offset, announced: false, choice: null });
}

function isFirstWinter({ coldSnap }: Colony): boolean {
  return yearOf(coldSnap.startDay) === 1;
}

function rationContribution(colony: Colony): PartialColonyModifiers {
  if (colony.coldSnap.choice !== 'ration' || !colony.coldSnap.announced) return {};
  if (colony.day >= coldSnapEnd(colony)) return {};
  return {
    rationPlan: { intake: BALANCE.rationedIntake, hungerRise: BALANCE.rationHungerRise },
  };
}
