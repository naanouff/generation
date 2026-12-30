import { stocksOf, type Colony } from '../game/colony';
import type { StockReason } from '../game/kernel/events';
import { FOOD_IDS, RESOURCE_DEFS, type ResourceId } from '../game/model/resources';
import type { DayFlows } from './journal';
import { hungerRelief, RESOURCE_LABELS } from './resourceLabels';

/** Les moyennes portent sur la dernière semaine : assez long pour lisser, assez court pour suivre une décision. */
export const AVERAGE_DAYS = 7;
export const CHART_DAYS = 14;

export const REASON_LABELS: Record<StockReason, string> = {
  harvest: 'récolte',
  hunt: 'chasse',
  workshop: 'atelier',
  fire: 'feu',
  meal: 'repas',
  drink: 'bue',
  spoil: 'gâté',
  build: 'chantier',
  wear: 'portée',
  return: 'rendue',
  share: 'partagé',
};

export type StatDay = {
  day: number;
  gained: number;
  used: number;
  parts: Array<{ label: string; amount: number }>;
};

export type StatTopic = {
  id: 'food' | 'water' | 'wood' | 'stone';
  title: string;
  unit: string;
  stock: number;
  gainedPerDay: number;
  usedPerDay: number;
  /** Jours de réserve au rythme actuel, ou null si rien ne se consomme. */
  daysLeft: number | null;
  days: StatDay[];
};

export type FoodStat = {
  id: ResourceId;
  label: string;
  relief: number;
  stock: number;
  gainedPerDay: number;
  eatenPerDay: number;
  spoiledPerDay: number;
};

export type StatsView = { averageDays: number; topics: StatTopic[]; foods: FoodStat[] };

type TopicDef = Pick<StatTopic, 'id' | 'title' | 'unit'> & {
  resources: readonly ResourceId[];
  reasons: readonly StockReason[];
};

const TOPICS: readonly TopicDef[] = [
  // Le séchoir change la forme des rations, pas leur nombre : il ne compte ni en gain ni en dépense.
  { id: 'food', title: 'Nourriture', unit: 'rations', resources: FOOD_IDS, reasons: ['harvest', 'hunt', 'meal', 'share', 'spoil'] },
  { id: 'wood', title: 'Bois', unit: 'bois', resources: ['wood'], reasons: ['harvest', 'fire', 'workshop', 'build'] },
  { id: 'water', title: 'Eau', unit: 'eau', resources: ['water'], reasons: ['harvest', 'drink', 'workshop', 'build'] },
  { id: 'stone', title: 'Pierre', unit: 'pierre', resources: ['stone'], reasons: ['harvest', 'workshop', 'build'] },
];

export function selectStats(days: readonly DayFlows[], colony: Colony): StatsView {
  const recent = days.slice(-AVERAGE_DAYS);
  const stocks = stocksOf(colony);
  const perDay = (sumOf: (day: DayFlows) => number): number =>
    recent.length === 0 ? 0 : recent.reduce((sum, day) => sum + sumOf(day), 0) / recent.length;

  return {
    averageDays: recent.length,
    topics: TOPICS.map((topic) => {
      const settled = days.map((day) => statDay(topic, day));
      const averaged = settled.slice(-AVERAGE_DAYS);
      const mean = (key: 'gained' | 'used'): number =>
        averaged.length === 0 ? 0 : averaged.reduce((sum, day) => sum + day[key], 0) / averaged.length;
      const stock = topic.resources.reduce((sum, id) => sum + stocks[id] * weightOf(id), 0);
      const usedPerDay = mean('used');
      return {
        id: topic.id,
        title: topic.title,
        unit: topic.unit,
        stock,
        gainedPerDay: mean('gained'),
        usedPerDay,
        daysLeft: usedPerDay > 0.01 ? stock / usedPerDay : null,
        days: settled.slice(-CHART_DAYS),
      };
    }),
    foods: FOOD_IDS.map((id) => ({
      id,
      label: RESOURCE_LABELS[id],
      relief: hungerRelief(id),
      stock: stocks[id],
      gainedPerDay: perDay((day) => ['harvest', 'hunt', 'workshop'].reduce(
        (sum, reason) => sum + Math.max(0, day.amount(id, reason as StockReason)), 0)),
      eatenPerDay: perDay((day) => -day.amount(id, 'meal')),
      spoiledPerDay: perDay((day) => -day.amount(id, 'spoil')),
    })),
  };
}

function statDay({ resources, reasons }: TopicDef, flows: DayFlows): StatDay {
  const parts = reasons
    .map((reason) => ({
      label: REASON_LABELS[reason],
      amount: resources.reduce((sum, id) => sum + flows.amount(id, reason) * weightOf(id), 0),
    }))
    .filter(({ amount }) => Math.abs(amount) >= 0.05);
  return {
    day: flows.day,
    gained: parts.reduce((sum, { amount }) => sum + Math.max(0, amount), 0),
    used: parts.reduce((sum, { amount }) => sum + Math.max(0, -amount), 0),
    parts,
  };
}

/** La nourriture se compte en rations, le reste en unités. */
function weightOf(id: ResourceId): number {
  const { category, rationValue } = RESOURCE_DEFS[id];
  return category === 'food' ? rationValue : 1;
}
