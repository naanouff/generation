import { isWorkHour, seasonForDay } from '../game/clock';
import {
  activeConstructionSite,
  standingCount,
  stocksOf,
  structureById,
  type Colony,
  type Job,
  type Person,
} from '../game/colony';
import { hutIndexOf, hutSlotOf } from '../game/heat';
import { resolveModifiers } from '../game/kernel/modifiers';

export type WeatherView = 'clear' | 'rain' | 'fog' | 'snow';

export type PersonActivity = Job | 'idle' | 'sleep' | 'hidden';

export type PersonIntent =
  | { kind: 'post'; job: Job }
  | { kind: 'fire' }
  | { kind: 'hut'; hutIndex: number }
  | { kind: 'wander' };

export type PersonView = {
  id: string;
  visible: boolean;
  job: Job | null;
  hutIndex: number | null;
  hutSlot: number;
  activity: PersonActivity;
  intent: PersonIntent;
};

export type ColonyView = {
  hour: number;
  weather: WeatherView;
  woodScale: number;
  foodScale: number;
  hutCount: number;
  dryerBuilt: boolean;
  site: { kind: 'hut' | 'dryer'; progress: number } | null;
  people: PersonView[];
};

export function colonyView(colony: Colony): ColonyView {
  const work = isWorkHour(colony.hour) && colony.outcome === 'playing';
  const stocks = stocksOf(colony);
  const site = activeConstructionSite(colony);
  return {
    hour: colony.hour,
    weather: weatherFor(colony),
    woodScale: stockScale(stocks.wood, 25),
    foodScale: stockScale(stocks.fresh + stocks.dried, 20),
    hutCount: standingCount(colony, 'hut'),
    dryerBuilt: structureById(colony, 'dryer')?.state === 'standing',
    site:
      site && (site.kind === 'hut' || site.kind === 'dryer')
        ? { kind: site.kind, progress: site.required > 0 ? site.points / site.required : 0 }
        : null,
    people: colony.people.map((person) => personView(colony, person, work)),
  };
}

function personView(colony: Colony, person: Person, work: boolean): PersonView {
  const hutIndex = hutIndexOf(colony, person);
  const hutSlot = hutSlotOf(colony, person);
  if (!person.alive) {
    return {
      id: person.id,
      visible: false,
      job: null,
      hutIndex: null,
      hutSlot: 0,
      activity: 'hidden',
      intent: { kind: 'fire' },
    };
  }
  if (!work) {
    return {
      id: person.id,
      visible: true,
      job: person.job,
      hutIndex,
      hutSlot,
      activity: 'sleep',
      intent: hutIndex === null ? { kind: 'fire' } : { kind: 'hut', hutIndex },
    };
  }
  if (person.job) {
    return {
      id: person.id,
      visible: true,
      job: person.job,
      hutIndex,
      hutSlot,
      activity: person.job,
      intent: { kind: 'post', job: person.job },
    };
  }
  return {
    id: person.id,
    visible: true,
    job: null,
    hutIndex,
    hutSlot,
    activity: 'idle',
    intent: { kind: 'wander' },
  };
}

function weatherFor(colony: Colony): WeatherView {
  const override = resolveModifiers(colony).weatherOverride;
  if (override) return override;
  const season = seasonForDay(colony.day);
  if (season === 'winter') return 'snow';
  if (season === 'autumn') return 'rain';
  return 'clear';
}

function stockScale(amount: number, start: number): number {
  return 0.35 + 0.65 * Math.min(1.6, amount / start);
}
