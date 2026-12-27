import { isWorkHour, seasonForDay } from '../game/clock';
import { coldSnapActive } from '../game/coldSnap';
import type { Colony, Job, Person } from '../game/colony';

export type WeatherView = 'clear' | 'rain' | 'fog' | 'snow';

export type PersonIntent =
  | { kind: 'post'; job: Job }
  | { kind: 'fire' }
  | { kind: 'wander' };

export type PersonView = {
  id: string;
  visible: boolean;
  job: Job | null;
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
  return {
    hour: colony.hour,
    weather: weatherFor(colony),
    woodScale: stockScale(colony.stocks.wood, 25),
    foodScale: stockScale(colony.stocks.fresh + colony.stocks.dried, 20),
    hutCount: colony.hutCount,
    dryerBuilt: colony.dryerBuilt,
    site: colony.site
      ? { kind: colony.site.kind, progress: colony.site.points / colony.site.required }
      : null,
    people: colony.people.map((person) => personView(person, work)),
  };
}

function personView(person: Person, work: boolean): PersonView {
  if (!person.alive) {
    return { id: person.id, visible: false, job: null, intent: { kind: 'fire' } };
  }
  if (!work) {
    return { id: person.id, visible: true, job: person.job, intent: { kind: 'fire' } };
  }
  if (person.job) {
    return { id: person.id, visible: true, job: person.job, intent: { kind: 'post', job: person.job } };
  }
  return { id: person.id, visible: true, job: null, intent: { kind: 'wander' } };
}

function weatherFor(colony: Colony): WeatherView {
  if (coldSnapActive(colony) || (colony.coldSnap.announced && colony.day >= colony.coldSnap.startDay)) {
    if (coldSnapActive(colony)) return 'snow';
  }
  const season = seasonForDay(colony.day);
  if (season === 'winter') return 'snow';
  if (season === 'autumn') return 'rain';
  return 'clear';
}

function stockScale(amount: number, start: number): number {
  return 0.35 + 0.65 * Math.min(1.6, amount / start);
}
