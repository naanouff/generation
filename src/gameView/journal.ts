import { seasonForDay, isWorkHour, yearOf } from '../game/clock';
import { JOBS, stocksOf, storageCapacityOf, fireOf, type Colony, type HealthCause, type HealthToll, type Job, type Person } from '../game/colony';
import type { DomainEvent, StockReason, VegetationChange } from '../game/kernel/events';
import type { GameCommand } from '../game/kernel/system';
import type { StructureInstance } from '../game/model/campPreset';
import { ANIMAL_DEFS } from '../game/model/animals';
import { resourceNodeDef } from '../game/model/resourceNodes';
import { lowFireNewsOf } from './lowFireLabels';
import { constructionObstacle, siteRefund } from '../game/systems/buildings';
import { FOOD_IDS, HIDE_IDS, rationsIn, RESOURCE_IDS, type ResourceId, type Stocks } from '../game/model/resources';
import { structureDef } from '../game/model/structures';
import { outdoorTempC } from '../game/systems/climate';
import { EVENT_DEFS } from '../game/systems/events';
import { knows } from '../game/systems/knowledge';
import { isExhausted } from '../game/systems/fatigue';
import { coldHurts, dailyWaterNeed, deathCause, hungerHurts, hungerSlows, lacksWater, mainHealthCause, thirstHurts, thirstSlows } from '../game/systems/needs';
import { placementTerrain, validateStructurePlacement } from '../game/systems/placement';
import { feltTempC } from '../game/systems/thermal';
import { valleyYear } from '../game/systems/valleyTally';
import { eraNews } from './eraLabels';
import { OBSTACLE_LABELS, PLACEMENT_LABELS } from './placementLabels';
import { leftNews, staysNews, thinksOfLeavingNews } from './departureLabels';
import { singleFoodNews } from './dietLabels';
import { illnessNews, recoveryNews } from './illnessLabels';
import { EXHAUSTED_EFFECT } from './fatigueLabels';
import { JOB_LABELS } from './jobLabels';
import { ending } from './ending';
import { KNOWLEDGE_LABELS } from './knowledgeLabels';
import { highlightsOf, type Highlight } from './highlights';
import type { News } from './news';
import { milestoneNews } from './milestoneLabels';
import { arrivalLine, birthLine, birthMissedLine, CAUSE_LABELS, clothedLine, growthLine, outfitReturnedLine, outfitThinLine, outfitWornOutLine } from './peopleLabels';
import { RESOURCE_LABELS } from './resourceLabels';
import { REASON_LABELS } from './stats';
import { SEEDS_NEWS } from './seedLabels';
import { seasonAndYear } from './seasonLabels';
import { structureLabel } from './structureLabels';

export type JournalKind = 'start' | 'order' | 'refused' | 'info' | 'warning' | 'death' | 'day' | 'end';

export type JournalEntry = {
  day: number;
  hour: number;
  kind: JournalKind;
  text: string;
  details: string[];
};

export type Journal = {
  readonly entries: readonly JournalEntry[];
  readonly days: readonly DayFlows[];
  recordCommand: (command: GameCommand, before: Colony, after: Colony) => void;
  recordStep: (before: Colony, after: Colony, events: readonly DomainEvent[]) => void;
  /** Une alerte qui ne vient pas de la partie, mais que le joueur doit lire. */
  warn: (colony: Colony, text: string) => void;
  /** Tout le journal en données simples, à ranger avec la partie. */
  state: () => JournalState;
};

export type JournalState = {
  entries: JournalEntry[];
  days: { day: number; flows: Record<string, number> }[];
  tally: DayTally;
  /** Les moments forts, pour l’accueil. */
  highlights: Highlight[];
};

/** Ce qui est entré et sorti des stocks pendant un jour soldé. */
export type DayFlows = {
  day: number;
  amount: (resource: ResourceId, reason: StockReason) => number;
};

type Range = { min: number; max: number };

/** What happened since the last settled day. */
type DayTally = {
  opening: readonly Person[];
  flows: Record<string, number>;
  jobHours: Record<string, Partial<Record<Job, number>>>;
  felt: Record<string, Range>;
  outdoor: Range;
  sampledHour: number;
};

const VEGETATION_LABELS: Record<VegetationChange, string> = {
  sprouted: 'nouvelle pousse',
  died: 'mort de vieillesse',
  fell: 'tombé',
  froze: 'gelé',
};

const STOCK_LINES: ReadonlyArray<{ label: string; ids: readonly ResourceId[] }> = [
  { label: 'nourriture', ids: FOOD_IDS },
  { label: 'eau', ids: ['water'] },
  { label: 'bois', ids: ['wood'] },
  { label: 'pierre', ids: ['stone'] },
];

type NeedThreshold = { need: 'hunger' | 'thirst' | 'cold'; reached: (person: Person) => boolean; effect: string };

const NEED_THRESHOLDS: readonly NeedThreshold[] = [
  { need: 'hunger', reached: hungerSlows, effect: 'travaille moitié moins' },
  { need: 'hunger', reached: hungerHurts, effect: 'perd de la santé chaque jour' },
  { need: 'thirst', reached: thirstSlows, effect: 'travaille moitié moins' },
  { need: 'thirst', reached: thirstHurts, effect: 'perd de la santé chaque jour' },
  { need: 'cold', reached: coldHurts, effect: 'perd de la santé chaque jour' },
];

const HEALTH_THRESHOLDS = [50, 25] as const;

/** Au-delà, les ordres et les alertes s’effacent ; les bilans, les faits et les morts restent. */
const KEPT_DAYS = 30;
const SHORT_LIVED: readonly JournalKind[] = ['order', 'refused', 'warning'];

/** Avec un état enregistré, le journal reprend où il s’était arrêté. */
export function createJournal(colony: Colony, saved?: JournalState): Journal {
  const entries: JournalEntry[] = [...(saved?.entries ?? [])];
  const settled = [...(saved?.days ?? [])];
  const days = settled.map(dayFlows);
  const highlights = [...(saved?.highlights ?? [])];
  let tally = saved?.tally ?? openTally(colony);

  const add = (at: Colony, kind: JournalKind, text: string, details: string[] = []): void => {
    entries.push({ day: at.day, hour: at.hour, kind, text, details });
  };
  const forget = (today: number): void => {
    const kept = entries.filter((entry) => today - entry.day <= KEPT_DAYS || !SHORT_LIVED.includes(entry.kind));
    if (kept.length < entries.length) entries.splice(0, entries.length, ...kept);
  };
  const addNews = (at: Colony, kind: JournalKind, { title, lines }: News): void => add(at, kind, title, lines);

  if (!saved) {
    add(colony, 'start', `Début de partie, graine ${colony.seed}`, [
      `Stocks : ${stockSummary(colony)}`,
      `Habitants : ${colony.people.map((person) => person.name).join(', ')}`,
    ]);
  }

  return {
    entries,
    days,
    warn: (at, text) => add(at, 'warning', text),
    state: () => ({ entries, days: settled, tally, highlights }),
    recordCommand(command, before, after) {
      const line = commandLine(command, before, after);
      if (line) add(before, line.kind, line.text);
      if (command.type !== 'build' && command.type !== 'cancelSite') return;
      const [had, has] = [stocksOf(before), stocksOf(after)];
      for (const id of RESOURCE_IDS) addFlow(tally, id, 'build', has[id] - had[id]);
    },
    recordStep(before, after, events) {
      if (before === after) return;
      sample(tally, before, after);
      highlights.push(...highlightsOf(after, events, highlights));
      for (const event of events) {
        if (event.type === 'stockMoved') {
          addFlow(tally, event.resource, event.reason, event.amount);
        }
        if (event.type === 'buildingCompleted') {
          add(after, 'info', `Terminé : ${structureLabel(event.kind).name}`);
        }
        if (event.type === 'huntEnded') {
          const prey = ANIMAL_DEFS[event.animal].label;
          add(after, 'info', event.hit ? `Chasse : ${prey} abattu, ${event.meat} viande` : `Chasse : ${prey} manqué, il fuit`);
        }
        if (event.type === 'vegetationChanged') {
          const { label } = resourceNodeDef(event.kind);
          add(after, 'info', `Végétation : ${label}, ${VEGETATION_LABELS[event.change]} (${event.count})`);
        }
        if (event.type === 'personBorn') add(after, 'info', birthLine(after.people, event.personId));
        if (event.type === 'personArrived') add(after, 'info', arrivalLine(after.people, event.personId));
        if (event.type === 'seedsReceived') add(after, 'info', `${SEEDS_NEWS.title} : ${SEEDS_NEWS.lines[0]}`);
        if (event.type === 'personClothed') add(after, 'info', clothedLine(after.people, event.personId));
        if (event.type === 'outfitThin') add(after, 'warning', outfitThinLine(after.people, event.personId));
        if (event.type === 'outfitWornOut') add(after, 'warning', outfitWornOutLine(after.people, event.personId));
        if (event.type === 'outfitReturned') add(after, 'info', outfitReturnedLine(after.people, event.personId));
        if (event.type === 'birthMissed') add(after, 'info', birthMissedLine(after.people, event));
        if (event.type === 'personGrew') add(after, 'info', growthLine(after.people, event.personId, event.age));
        if (event.type === 'knowledgeOpened') {
          const { name, gain, earned } = KNOWLEDGE_LABELS[event.id];
          add(after, 'info', `Savoir ouvert : ${name}`, [earned, gain]);
        }
        if (event.type === 'workshopGiven') {
          add(after, 'info', `Cadeau du savoir ${KNOWLEDGE_LABELS[event.from].name} : ${structureLabel(event.kind).name}`);
        }
        if (event.type === 'milestoneMoved') {
          const { title, lines } = milestoneNews(after, event.change);
          add(after, event.change === 'lost' ? 'warning' : 'info', title, lines);
        }
        if (event.type === 'eraEnded') {
          const { title, lines } = eraNews(after);
          add(after, 'info', title, lines);
        }
        if (event.type === 'personFellIll') add(after, 'warning', illnessNews(after.people, event.personId, event.illness));
        if (event.type === 'personRecovered') add(after, 'info', recoveryNews(after.people, event.personId));
        if (event.type === 'personThinksOfLeaving') addNews(after, 'warning', thinksOfLeavingNews(after.people, event.personId));
        if (event.type === 'personStays') addNews(after, 'info', staysNews(after.people, event.personId));
        if (event.type === 'personLeft') addNews(after, 'warning', leftNews(after.people, event.personId));
        if (event.type === 'personDied') {
          const person = after.people.find((entry) => entry.id === event.personId);
          if (person) add(after, 'death', deathLine(person), [`Ce qui l’a emporté : ${tollText(person.wounds)}`]);
        }
        if (event.type === 'daySettled') {
          entries.push({
            day: event.day,
            hour: 24,
            kind: 'day',
            text: dayTitle(event.day, tally, after),
            details: dayDetails(tally, after),
          });
          const closed = { day: event.day, flows: tally.flows };
          settled.push(closed);
          days.push(dayFlows(closed));
          tally = openTally(after);
          forget(event.day);
          const year = yearOf(event.day);
          if (yearOf(event.day + 1) !== year) {
            entries.push({ day: event.day, hour: 24, kind: 'info', text: valleyLine(after, year), details: [] });
          }
          const season = seasonForDay(event.day + 1);
          if (season !== seasonForDay(event.day)) add(after, 'info', `Saison : ${seasonAndYear(event.day + 1)}`);
        }
        const crisis = lowFireNewsOf(after, event);
        if (crisis) add(after, 'info', `${crisis.title}. ${crisis.lines.join(' ')}`);
        if (event.type === 'dilemmaAnnounced') {
          const def = EVENT_DEFS.find((entry) => entry.id === event.eventId);
          if (def) add(after, 'info', def.dilemmaText(after));
        }
      }
      for (const warning of warningsBetween(before, after)) add(after, 'warning', warning);
      const story = before.outcome === 'playing' ? ending(after) : null;
      if (story) add(after, 'end', story.title, [...story.lines, `Stocks : ${stockSummary(after)}`]);
    },
  };
}

/** The whole run as plain text, made to be pasted in a message or saved to a file. */
export function journalText(journal: Journal, colony: Colony): string {
  const head = [
    `Journal Tison · graine ${colony.seed} · jour ${colony.day}, ${clockLabel(colony.hour)} · ${outcomeText(colony)}`,
    `Constructions : ${structuresText(colony)}`,
    '',
  ];
  const body = journal.entries.flatMap((entry) => [
    `J${entry.day} ${clockLabel(entry.hour)} [${KIND_LABELS[entry.kind]}] ${entry.text}`,
    ...entry.details.map((detail) => `    ${detail}`),
  ]);
  return [...head, ...body, ''].join('\n');
}

const KIND_LABELS: Record<JournalKind, string> = {
  start: 'départ',
  order: 'ordre',
  refused: 'refus',
  info: 'info',
  warning: 'alerte',
  death: 'mort',
  day: 'bilan',
  end: 'fin',
};

export function clockLabel(hour: number): string {
  const minutes = Math.floor(hour * 60 + 1e-6);
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

function dayFlows({ day, flows }: JournalState['days'][number]): DayFlows {
  return { day, amount: (resource, reason) => flows[flowKey(resource, reason)] ?? 0 };
}

function openTally(colony: Colony): DayTally {
  const outdoor = outdoorTempC(colony);
  return {
    opening: colony.people,
    flows: {},
    jobHours: {},
    felt: {},
    outdoor: { min: outdoor, max: outdoor },
    sampledHour: -1,
  };
}

function addFlow(tally: DayTally, resource: ResourceId, reason: StockReason, amount: number): void {
  if (Math.abs(amount) < 1e-9) return;
  const key = flowKey(resource, reason);
  tally.flows[key] = (tally.flows[key] ?? 0) + amount;
}

function sample(tally: DayTally, before: Colony, after: Colony): void {
  const hours = (after.day - before.day) * 24 + after.hour - before.hour;
  if (hours > 0 && isWorkHour(before.hour)) {
    for (const person of before.people) {
      if (!person.job) continue;
      const worked = (tally.jobHours[person.id] ??= {});
      worked[person.job] = (worked[person.job] ?? 0) + hours;
    }
  }
  const hour = Math.floor(before.hour);
  if (hour === tally.sampledHour) return;
  tally.sampledHour = hour;
  widen(tally.outdoor, outdoorTempC(before));
  for (const person of before.people) {
    if (!person.alive) continue;
    const felt = feltTempC(before, person);
    const range = tally.felt[person.id];
    if (range) widen(range, felt);
    else tally.felt[person.id] = { min: felt, max: felt };
  }
}

function widen(range: Range, value: number): void {
  range.min = Math.min(range.min, value);
  range.max = Math.max(range.max, value);
}

function warningsBetween(before: Colony, after: Colony): string[] {
  const warnings: string[] = [];
  const fireBefore = fireOf(before);
  const fireAfter = fireOf(after);
  if (fireBefore?.lit && fireAfter && !fireAfter.lit) {
    warnings.push(`Le feu s’éteint, il reste ${qty(stocksOf(after).wood)} bois`);
  }
  if (fireBefore && !fireBefore.lit && fireAfter?.lit) warnings.push('Le feu reprend');
  if (!lacksWater(before) && lacksWater(after)) {
    warnings.push(`L’eau va manquer ce soir : il en reste ${qty(stocksOf(after).water)}, il en faut ${qty(dailyWaterNeed(after))}. Envoyez à l’Eau`);
  }
  const singleFood = singleFoodNews(before, after);
  if (singleFood) warnings.push(singleFood);
  after.people.forEach((person, index) => {
    const previous = before.people[index];
    if (!previous || !person.alive || previous === person) return;
    for (const { need, reached, effect } of NEED_THRESHOLDS) {
      if (!reached(previous) && reached(person)) {
        warnings.push(`${person.name} : ${CAUSE_LABELS[need]} ${Math.round(person[need])}, ${effect}`);
      }
    }
    if (!isExhausted(previous) && isExhausted(person)) {
      warnings.push(`${person.name} : fatigue ${Math.round(person.fatigue)}, ${EXHAUSTED_EFFECT}. Laissez quelqu’un sans métier`);
    }
    for (const at of HEALTH_THRESHOLDS) {
      if (previous.health > at && person.health <= at) {
        const cause = mainHealthCause(person);
        warnings.push(`${person.name} : santé ${Math.round(person.health)}${cause ? `, surtout ${CAUSE_LABELS[cause]}` : ''}`);
      }
    }
  });
  return warnings;
}

/** Ce que le stock plein n’a pas pu reprendre d’un chantier annulé. */
function lostRefund(site: StructureInstance, before: Colony, after: Colony): string {
  const refund = siteRefund(site);
  const [had, has] = [stocksOf(before), stocksOf(after)];
  const lost = RESOURCE_IDS.map((id) => ({ id, amount: (refund[id] ?? 0) - (has[id] - had[id]) })).filter(({ amount }) => amount >= 0.05);
  return lost.length > 0 ? `. Stock plein, perdu : ${lost.map(({ id, amount }) => `${qty(amount)} ${RESOURCE_LABELS[id]}`).join(', ')}` : '';
}

function commandLine(
  command: GameCommand,
  before: Colony,
  after: Colony
): { kind: 'order' | 'refused'; text: string } | null {
  switch (command.type) {
    // Le rythme du joueur n’apprend rien sur la saison.
    case 'speed':
    case 'togglePause':
      return null;
    case 'assign': {
      const from = before.assignments[command.job];
      const to = after.assignments[command.job];
      const label = JOB_LABELS[command.job];
      if (from === to) return { kind: 'refused', text: `Refusé : ${label}, personne à déplacer` };
      const names = after.people.filter((person) => person.job === command.job).map((person) => person.name);
      return { kind: 'order', text: `${label} : ${from} → ${to} (${names.join(', ') || 'personne'})` };
    }
    case 'build': {
      const label = structureLabel(command.kind).name;
      const site = after.structures.find((structure) => !before.structures.some((old) => old.id === structure.id));
      if (site) {
        return {
          kind: 'order',
          text: `Chantier ouvert : ${label} en ${qty(site.position.x)}, ${qty(site.position.z)}, ${costText(command.kind)}`,
        };
      }
      return { kind: 'refused', text: `Refusé : ${label}, ${buildRefusal(command, before)}` };
    }
    case 'cancelSite': {
      const site = before.structures.find((structure) => !after.structures.some((kept) => kept.id === structure.id));
      return site ? { kind: 'order', text: `Chantier annulé : ${structureLabel(site.kind).name}${lostRefund(site, before, after)}` } : null;
    }
    case 'prioritizeNode':
      return { kind: 'order', text: `Gisement prioritaire : ${command.nodeId ?? 'aucun'}` };
    case 'coldSnap':
      return eventLine('coldSnap', command.choice, before, after);
    case 'eventChoice':
      return eventLine(command.eventId, command.choiceId, before, after);
    case 'restart':
      return null;
  }
}

function eventLine(
  eventId: string,
  choiceId: string,
  before: Colony,
  after: Colony
): { kind: 'order'; text: string } | null {
  if (before === after) return null;
  const choice = EVENT_DEFS.find((def) => def.id === eventId)?.choices.find((entry) => entry.id === choiceId);
  return { kind: 'order', text: `Choix : ${choice?.label ?? choiceId}` };
}

function buildRefusal(command: Extract<GameCommand, { type: 'build' }>, colony: Colony): string {
  const contract = structureDef(command.kind)?.constructible;
  if (!contract) return 'bâtiment inconnu';
  if (contract.knowledge && !knows(colony, contract.knowledge)) {
    return `il faut le savoir ${KNOWLEDGE_LABELS[contract.knowledge].name}`;
  }
  const obstacle = constructionObstacle(colony, command.kind);
  if (obstacle === 'cost') {
    const stocks = stocksOf(colony);
    const hungry = (contract.rations ?? 0) - rationsIn(stocks);
    return [
      ...RESOURCE_IDS.filter((id) => (contract.cost[id] ?? 0) > stocks[id] + 1e-9).map(
        (id) => `il manque ${qty((contract.cost[id] ?? 0) - stocks[id])} ${RESOURCE_LABELS[id]}`
      ),
      ...(hungry > 0 ? [`il manque ${qty(hungry)} rations`] : []),
    ].join(', ');
  }
  if (obstacle && obstacle !== 'built') return OBSTACLE_LABELS[obstacle];
  if (command.x === undefined || command.z === undefined) return 'aucun emplacement';
  const pose = { x: command.x, z: command.z, yaw: command.yaw ?? 0 };
  const check = validateStructurePlacement(colony, placementTerrain(), command.kind, pose);
  return check.ok ? 'nombre maximum atteint' : (PLACEMENT_LABELS[check.reason] ?? check.reason);
}

function costText(kind: string): string {
  const { cost = {}, rations, sows } = structureDef(kind)?.constructible ?? {};
  const parts = RESOURCE_IDS.filter((id) => cost[id]).map((id) => `${cost[id]} ${RESOURCE_LABELS[id]}`);
  if (rations) parts.push(`${rations} rations`);
  if (sows) parts.push('le sac de graines');
  return parts.length > 0 ? `coût ${parts.join(', ')}` : 'sans matière';
}

function dayTitle(day: number, tally: DayTally, after: Colony): string {
  const fire = fireOf(after);
  const fireText = fire ? (fire.lit ? 'feu allumé' : 'feu éteint') : 'pas de feu';
  return `${seasonAndYear(day)}, dehors ${degrees(tally.outdoor)}, ${fireText}`;
}

function dayDetails(tally: DayTally, after: Colony): string[] {
  const stocks = STOCK_LINES.map(({ label, ids }) => {
    const moves = (Object.keys(REASON_LABELS) as StockReason[]).flatMap((reason) => {
      const amount = ids.reduce((sum, id) => sum + (tally.flows[flowKey(id, reason)] ?? 0), 0);
      return Math.abs(amount) >= 0.05 ? [`${REASON_LABELS[reason]} ${signed(amount)}`] : [];
    });
    return `${stockLine(label, ids, after)}${moves.length > 0 ? ` (${moves.join(', ')})` : ''}`;
  });
  const people = after.people
    .filter((person) => tally.opening.some((before) => before.id === person.id && before.alive))
    .map((person) => personDay(person, tally));
  return [...stocks, `garde-manger : ${pantryText(after)}`, ...hidesLine(after), ...idleWorkshops(tally), ...people];
}

const IDLE_WORKSHOPS: ReadonlyArray<{ job: Job; makes: ResourceId; text: string }> = [
  { job: 'drying', makes: 'dried', text: 'séchoir : rien à sécher, les œufs ne se sèchent pas' },
  { job: 'scraping', makes: 'scrapedHide', text: 'grattage : aucune peau brute, la chasse en rapporte' },
  { job: 'sewing', makes: 'outfit', text: 'couture : aucune peau grattée, le cadre à peaux en donne' },
];

/** Une journée d’atelier sans rien à transformer ne se voit pas ailleurs. */
function idleWorkshops(tally: DayTally): string[] {
  return IDLE_WORKSHOPS.filter(({ job, makes }) => {
    const worked = Object.values(tally.jobHours).some((hours) => (hours[job] ?? 0) >= 0.5);
    return worked && !tally.flows[flowKey(makes, 'workshop')];
  }).map(({ text }) => text);
}

function hidesLine(colony: Colony): string[] {
  const stocks = stocksOf(colony);
  const kept = HIDE_IDS.filter((id) => stocks[id] >= 0.05).map((id) => `${RESOURCE_LABELS[id]} ${qty(stocks[id])}`);
  return kept.length > 0 ? [`peaux : ${kept.join(', ')}`] : [];
}

function pantryText(colony: Colony): string {
  const stocks = stocksOf(colony);
  const foods = FOOD_IDS.filter((id) => stocks[id] >= 0.05).map((id) => `${RESOURCE_LABELS[id]} ${qty(stocks[id])}`);
  return foods.length > 0 ? `${foods.join(', ')} = ${qty(rationsIn(stocks))} rations` : 'vide';
}

function personDay(person: Person, tally: DayTally): string {
  const opening = tally.opening.find((entry) => entry.id === person.id)!;
  const worked = tally.jobHours[person.id];
  const jobs = JOBS.filter((job) => (worked?.[job] ?? 0) >= 0.5).map(
    (job) => `${JOB_LABELS[job]} ${Math.round(worked![job]!)} h`
  );
  const causes = Object.keys(person.toll) as HealthCause[];
  const lost = tollText(Object.fromEntries(causes.map((cause) => [cause, person.toll[cause] - opening.toll[cause]])) as HealthToll);
  const felt = tally.felt[person.id];
  return [
    `${person.name} : ${jobs.join(' + ') || 'sans poste'}`,
    `santé ${Math.round(opening.health)} → ${Math.round(person.health)}${lost ? ` (perdu : ${lost})` : ''}`,
    `faim ${Math.round(person.hunger)}`,
    `soif ${Math.round(person.thirst)}`,
    `froid ${Math.round(person.cold)}`,
    ...(person.fatigue > 0 ? [`fatigue ${Math.round(person.fatigue)}`] : []),
    ...(felt ? [`ressenti ${degrees(felt)}`] : []),
  ].join(' · ');
}

function valleyLine(colony: Colony, year: number): string {
  const { treesFelled, treesSprouted, treesDied, gameKilled, gameReturned } = valleyYear(colony, year);
  const trees = [
    counted(treesFelled, 'arbre coupé', 'arbres coupés'),
    counted(treesSprouted, 'nouvelle pousse', 'nouvelles pousses'),
    counted(treesDied, 'mort de vieillesse', 'morts de vieillesse'),
  ];
  const game = [counted(gameKilled, 'bête tuée', 'bêtes tuées'), counted(gameReturned, 'revenue', 'revenues')];
  return `Vallée, an ${year} : ${trees.join(', ')} ; ${game.join(', ')}`;
}

function counted(count: number, one: string, many: string): string {
  return `${count} ${count > 1 ? many : one}`;
}

function deathLine(person: Person): string {
  const cause = deathCause(person);
  return `${person.name} meurt : ${cause ? CAUSE_LABELS[cause] : 'cause inconnue'}`;
}

function tollText(toll: Record<HealthCause, number>): string {
  return (Object.entries(toll) as Array<[HealthCause, number]>)
    .filter(([, amount]) => amount >= 0.05)
    .sort((left, right) => right[1] - left[1])
    .map(([cause, amount]) => `${CAUSE_LABELS[cause]} ${qty(amount)}`)
    .join(', ');
}

function outcomeText(colony: Colony): string {
  return colony.outcome === 'playing' ? 'partie en cours' : 'partie perdue';
}

function structuresText(colony: Colony): string {
  const built = colony.structures.filter((structure) => structureDef(structure.kind)?.constructible);
  if (built.length === 0) return 'aucune';
  return built
    .map(({ kind, position, state }) => {
      const place = `${structureLabel(kind).name} (${qty(position.x)}, ${qty(position.z)})`;
      return state === 'site' ? `${place} en chantier` : place;
    })
    .join(', ');
}

function stockSummary(colony: Colony): string {
  return STOCK_LINES.map(({ label, ids }) => stockLine(label, ids, colony)).join(', ');
}

function stockLine(label: string, ids: readonly ResourceId[], colony: Colony): string {
  const stocks: Stocks = stocksOf(colony);
  const total = ids.reduce((sum, id) => sum + stocks[id], 0);
  return `${label} ${qty(total)}/${qty(storageCapacityOf(colony, ids[0]!))}`;
}

function flowKey(resource: ResourceId, reason: StockReason): string {
  return `${resource}:${reason}`;
}

function degrees(range: Range): string {
  return `${Math.round(range.min)}° à ${Math.round(range.max)}°`;
}

function signed(value: number): string {
  return value < 0 ? `−${qty(-value)}` : `+${qty(value)}`;
}

function qty(value: number): string {
  return (Math.round(value * 10) / 10).toString();
}
