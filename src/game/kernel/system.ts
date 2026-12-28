import type { Colony } from '../colony';
import type { DomainEvent } from './events';
import type { ColonyModifiers, PartialColonyModifiers } from './modifiers';

export type GameCommand =
  | { type: 'speed'; speed: 0 | 1 | 2 | 4 }
  | { type: 'togglePause' }
  | { type: 'assign'; job: import('../colony').Job; delta: number }
  | { type: 'build'; kind: string; x?: number; z?: number; yaw?: number }
  | { type: 'cancelSite'; siteId?: string }
  | { type: 'prioritizeNode'; nodeId: string | null }
  | { type: 'coldSnap'; choice: 'ration' | 'hold' }
  | { type: 'eventChoice'; eventId: string; choiceId: string }
  | { type: 'restart'; seed?: number };

export type HourWindow = {
  hours: number;
  workHours: number;
};

export type SimulationContext = {
  modifiers: ColonyModifiers;
  emit: (event: DomainEvent) => void;
};

export type SimulationSystem = {
  id: string;
  contributeModifiers?: (colony: Colony) => PartialColonyModifiers;
  handleCommand?: (colony: Colony, command: GameCommand, ctx: SimulationContext) => Colony;
  tickHours?: (colony: Colony, window: HourWindow, ctx: SimulationContext) => Colony;
  settleDay?: (colony: Colony, ctx: SimulationContext) => Colony;
};
