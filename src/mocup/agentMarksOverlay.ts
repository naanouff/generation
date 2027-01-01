import type { Colony } from '../game/colony';
import { selectAgentMarks } from '../gameView/agentMarks';
import { colonyView } from '../gameView/colonyView';
import type { SelectionTarget } from '../gameView/selection';
import { paintAgentMarks } from '../hud/agentMarksHud';
import type { ValleyProject } from './ValleyProject';

/** Les pastilles qui suivent les habitants à l’écran. */
export function paintColonyAgentMarks(
  canvas: HTMLCanvasElement,
  bounds: DOMRect,
  colony: Colony,
  selected: SelectionTarget | null,
  hovered: SelectionTarget | null,
  project: ValleyProject
): void {
  const root = document.querySelector<HTMLElement>('#hud-agent-marks');
  if (!root) return;
  const projected = project.projectAgentMarkAnchors(canvas, colony);
  const anchors = new Map<string, { x: number; y: number } | null>();
  for (const [id, point] of projected) {
    anchors.set(id, point ? { x: point.x + bounds.left, y: point.y + bounds.top } : null);
  }
  const view = colonyView(colony);
  const shown = project.shownAgents();
  const marks = selectAgentMarks(
    colony.people.map((person, index) => ({
      id: person.id,
      name: person.name,
      shown: shown[index] ?? false,
      view: view.people[index]!,
    })),
    hovered,
    selected
  );
  paintAgentMarks(root, marks, anchors);
}
