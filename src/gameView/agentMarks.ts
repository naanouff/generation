import { activityMark } from './activityMarks';
import type { PersonActivity, PersonIntent, PersonView } from './colonyView';
import { JOB_LABELS } from './jobLabels';
import type { SelectionTarget } from './selection';

export const ADULT_MARK_HEIGHT = 2.35;

export type AgentMarkPerson = {
  id: string;
  name: string;
  shown: boolean;
  view: PersonView;
};

export type AgentMark = {
  id: string;
  name: string;
  icon: string | null;
  color: readonly [number, number, number] | null;
  open: boolean;
  action: string;
  detail: string;
};

export type AgentActionSource = {
  activity: PersonActivity;
  intent: PersonIntent;
};

export function agentMarkHeadOffset(scale: number): number {
  return ADULT_MARK_HEIGHT * scale;
}

export function agentActionCopy(person: AgentActionSource): { action: string; detail: string } {
  if (person.activity === 'idle') return { action: 'Camp', detail: 'au camp' };
  if (person.activity === 'sleep') return { action: 'Nuit', detail: person.intent.kind === 'hut' ? 'vers la hutte' : 'à même le sol' };
  if (person.activity === 'ill') return { action: 'Malade', detail: 'couché près du feu' };
  if (person.activity === 'hidden') return { action: 'Camp', detail: 'au camp' };
  const action = JOB_LABELS[person.activity];
  if (person.intent.kind === 'node') return { action, detail: 'vers le gisement' };
  if (person.intent.kind === 'prey') return { action, detail: 'sur la piste du gibier' };
  if (person.intent.kind === 'site') return { action, detail: 'vers le chantier' };
  return { action, detail: 'au poste' };
}

export function selectAgentMarks(
  people: readonly AgentMarkPerson[],
  hover: SelectionTarget | null,
  selection: SelectionTarget | null
): AgentMark[] {
  const focusId = agentFocusId(selection) ?? agentFocusId(hover);
  const marks: AgentMark[] = [];
  for (const person of people) {
    if (!person.shown || person.view.activity === 'hidden') continue;
    const chip = activityMark(person.view.activity);
    const open = person.id === focusId;
    if (!chip && !open) continue;
    const copy = agentActionCopy(person.view);
    marks.push({
      id: person.id,
      name: person.name,
      icon: chip?.icon ?? null,
      color: chip?.color ?? null,
      open,
      action: copy.action,
      detail: copy.detail,
    });
  }
  return marks;
}

function agentFocusId(target: SelectionTarget | null): string | null {
  return target?.kind === 'agent' ? target.id : null;
}
