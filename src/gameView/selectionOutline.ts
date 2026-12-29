import type { Colony } from '../game/colony';
import { isTargetSelectable, targetId, type SelectionTarget } from './selection';

export type OutlineSubject =
  | { kind: 'agent'; id: string }
  | { kind: 'animal'; id: string }
  | { kind: 'hut'; index: number }
  | { kind: 'building'; id: string }
  | { kind: 'ghost'; building: string; id: string }
  | { kind: 'node'; id: string };

export function outlineSubject(colony: Colony, target: SelectionTarget): OutlineSubject | null {
  if (!isTargetSelectable(colony, target)) return null;
  if (target.kind === 'agent') return { kind: 'agent', id: target.id };
  if (target.kind === 'animal') return { kind: 'animal', id: target.id };
  if (target.kind === 'hut') return { kind: 'hut', index: target.index };
  if (target.kind === 'building') return { kind: 'building', id: target.id };
  if (target.kind === 'site') {
    const site = colony.structures.find((structure) => structure.id === target.id && structure.state === 'site');
    if (!site) return null;
    return { kind: 'ghost', building: site.kind, id: site.id };
  }
  if (target.kind === 'node') return { kind: 'node', id: target.id };
  return null;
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
