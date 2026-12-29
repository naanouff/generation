import type { GameCommand } from '../game/step';
import type { InspectView } from '../gameView/selection';

export type BuildDraftHud = {
  activeKind: string | null;
  cancelVisible: boolean;
};

export function buildDraftHud(draft: { kind: string } | null): BuildDraftHud {
  return {
    activeKind: draft?.kind ?? null,
    cancelVisible: draft !== null,
  };
}

export function draftActionsVisible(
  draft: { pinned: boolean; valid: boolean } | null
): boolean {
  return draft?.pinned === true;
}

export function draftActionsPosition(anchor: { x: number; y: number }): {
  left: number;
  top: number;
} {
  return {
    left: Math.round(anchor.x),
    top: Math.max(76, Math.round(anchor.y - 10)),
  };
}

export function siteCancelCommand(view: InspectView): GameCommand | null {
  if (view.kind !== 'site' || !view.canCancel) return null;
  return { type: 'cancelSite', siteId: view.siteId };
}
