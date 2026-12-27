import { activeConstructionSite, structureById, type Colony, type Job } from '../game/colony';
import { isTargetSelectable, targetId, type SelectionTarget } from './selection';

export type OutlineSubject =
  | { kind: 'agent'; id: string }
  | { kind: 'hut'; index: 0 | 1 | 2 }
  | { kind: 'dryer' }
  | { kind: 'ghost'; building: 'hut' | 'dryer' }
  | { kind: 'fire' }
  | { kind: 'post'; job: Job }
  | { kind: 'plot'; plot: 'hut' | 'dryer' };

export function outlineSubject(colony: Colony, target: SelectionTarget): OutlineSubject | null {
  if (!isTargetSelectable(colony, target)) return null;
  if (target.kind === 'agent') return { kind: 'agent', id: target.id };
  if (target.kind === 'hut') {
    return structureById(colony, `hut:${target.index}`)?.state === 'standing'
      ? { kind: 'hut', index: target.index }
      : { kind: 'plot', plot: 'hut' };
  }
  if (target.kind === 'dryer') {
    return structureById(colony, 'dryer')?.state === 'standing'
      ? { kind: 'dryer' }
      : { kind: 'plot', plot: 'dryer' };
  }
  if (target.kind === 'site') {
    const site = activeConstructionSite(colony);
    if (site?.kind === 'hut' || site?.kind === 'dryer') {
      return { kind: 'ghost', building: site.kind };
    }
    return null;
  }
  if (target.kind === 'fire') return { kind: 'fire' };
  return { kind: 'post', job: target.job };
}

export function outlinePasses(
  colony: Colony,
  selected: SelectionTarget | null,
  hovered: SelectionTarget | null
): { selection: OutlineSubject | null; hover: OutlineSubject | null } {
  const selection = selected ? outlineSubject(colony, selected) : null;
  const hoverSubject = hovered ? outlineSubject(colony, hovered) : null;
  const same = Boolean(selected && hovered && targetId(selected) === targetId(hovered));
  return { selection, hover: same ? null : hoverSubject };
}
