import type { Colony } from './colony';
import {
  createPlayedColony,
  dispatchCommand,
  openColony,
  resolveDay as resolveSimDay,
  springBirth,
  stepGame,
  tickOutcome,
  type GameCommand,
} from './kernel/runner';

export type { GameCommand };

export function createGame(seed: number): Colony {
  return createPlayedColony(seed);
}

export function applyCommand(colony: Colony, command: GameCommand): Colony {
  return dispatchCommand(colony, command).colony;
}

export function tickGame(colony: Colony, deltaSeconds: number): Colony {
  return stepGame(colony, deltaSeconds).colony;
}

export function resolveDay(colony: Colony): Colony {
  return resolveSimDay(colony);
}

export { dispatchCommand, openColony, springBirth, stepGame, tickOutcome };
