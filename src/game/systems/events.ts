import { BALANCE } from '../balance';
import { seasonStart, yearOf } from '../clock';
import type { Colony } from '../colony';
import type { PartialColonyModifiers } from '../kernel/modifiers';
import { rngInt, rollFor } from '../rng';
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
  isActive: (colony: Colony) => boolean;
  contributeModifiers: (colony: Colony) => PartialColonyModifiers;
  dilemmaText: (colony: Colony) => string;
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
  isActive: (colony) =>
    colony.day >= colony.coldSnap.startDay &&
    colony.day < coldSnapEnd(colony),
  contributeModifiers: (colony) => {
    if (!coldSnapEvent.isActive(colony)) {
      return rationContribution(colony);
    }
    return {
      outdoorTempOffsetC: -(isFirstWinter(colony) ? BALANCE.coldSnapDropC : BALANCE.laterColdSnapDropC),
      weatherOverride: 'snow',
      fireWoodFactor: BALANCE.coldSnapFireFactor,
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
  startDay: visitDay,
  announceDay: visitDay,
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

const BASE_EVENT_DEFS: EventDef[] = [coldSnapEvent, visitorsEvent];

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
  emit: (event: { type: 'dilemmaAnnounced'; eventId: string; day: number }) => void
): Colony {
  let next = colony;
  for (const def of EVENT_DEFS) {
    const runtime = eventRuntime(next, def.id);
    if (runtime.announced || next.day !== def.announceDay(next)) continue;
    next = withEventRuntime(next, def.id, { ...runtime, announced: true });
    next = { ...next, paused: true, pauseReason: 'event' };
    emit({ type: 'dilemmaAnnounced', eventId: def.id, day: next.day });
  }
  return next;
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
  const blockedJobs = new Set<import('../colony').Job>();
  let rationPlan: PartialColonyModifiers['rationPlan'];

  for (const def of EVENT_DEFS) {
    const extra = def.contributeModifiers(colony);
    outdoorTempOffsetC += extra.outdoorTempOffsetC ?? 0;
    if (extra.weatherOverride) weatherOverride = extra.weatherOverride;
    if (extra.fireWoodFactor !== undefined) fireWoodFactor *= extra.fireWoodFactor;
    if (extra.blockedJobs) {
      for (const job of extra.blockedJobs) blockedJobs.add(job);
    }
    if (extra.rationPlan) rationPlan = extra.rationPlan;
  }

  return { outdoorTempOffsetC, weatherOverride, fireWoodFactor, blockedJobs, rationPlan };
}

export function startColdSnapDay(colony: Colony): number {
  return rngInt(colony.rng, BALANCE.coldSnapFirstDay, BALANCE.coldSnapLastDay).value;
}

/** Au premier jour d’une année, le coup de froid de l’hiver à venir est tiré et les questions se reposent. */
export function openYear(colony: Colony): Colony {
  const winter = seasonStart(yearOf(colony.day), 'winter')!;
  const { laterColdSnapFirstOffset: first, laterColdSnapLastOffset: last } = BALANCE;
  const offset = first + Math.floor(rollFor(colony.seed, `coldSnap:${yearOf(colony.day)}`) * (last - first + 1));
  const next = withEventRuntime(colony, 'coldSnap', { startDay: winter + offset, announced: false, choice: null });
  return withEventRuntime(next, 'visitors', { startDay: visitDay(next), announced: false, choice: null });
}

/** Le premier jour sans coup de froid. */
function coldSnapEnd({ coldSnap }: Colony): number {
  return coldSnap.startDay + BALANCE.coldSnapDays;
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
