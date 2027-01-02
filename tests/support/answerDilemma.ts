import type { Colony } from '../../src/game/colony';
import { dispatchCommand } from '../../src/game/step';
import { pendingDilemma } from '../../src/game/systems/events';

/** Répond à la question en cours par son dernier choix : tenir, ou laisser partir. */
export function answerDilemma(colony: Colony, choiceId?: string): Colony {
  const dilemma = pendingDilemma(colony);
  if (!dilemma) return colony;
  const choice = choiceId ?? dilemma.choices.at(-1)!.id;
  return dispatchCommand(colony, { type: 'eventChoice', eventId: dilemma.id, choiceId: choice }).colony;
}
