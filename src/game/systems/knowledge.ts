import { BALANCE } from '../balance';
import type { Colony } from '../colony';
import type { EventSink } from '../kernel/events';
import { KNOWLEDGE_DEFS, type Craft, type KnowledgeId } from '../model/knowledge';

export function countCraft(colony: Colony, craft: Craft, amount: number): Colony {
  if (amount === 0) return colony;
  const { work } = colony.knowledge;
  return { ...colony, knowledge: { ...colony.knowledge, work: { ...work, [craft]: work[craft] + amount } } };
}

export function knows(colony: Colony, id: KnowledgeId): boolean {
  return colony.knowledge.opened[id] !== undefined;
}

/** Ouvre chaque savoir dont tout le travail est fait. */
export function openKnowledge(colony: Colony, emit: EventSink['emit'] = () => undefined): Colony {
  let next = colony;
  for (const { id, needs } of Object.values(KNOWLEDGE_DEFS)) {
    if (knows(next, id)) continue;
    const { work, opened } = next.knowledge;
    const done = (Object.entries(needs) as Array<[Craft, number]>).every(([craft, needed]) => work[craft] >= needed - 1e-9);
    if (!done) continue;
    next = { ...next, knowledge: { work, opened: { ...opened, [id]: next.day } } };
    emit({ type: 'knowledgeOpened', id, day: next.day });
  }
  return next;
}

/** Ce que l’outil ajoute à la coupe du bois et à la taille de la pierre. */
export function toolYield(colony: Colony): number {
  return knows(colony, 'polishedStone') ? BALANCE.polishedStoneYield : 1;
}

/** Une peau se met quand il fait froid et se retire dès que l’on est bien. */
export function withHideWarmth(colony: Colony, tempC: number): number {
  if (!knows(colony, 'hides') || tempC >= BALANCE.comfortTempC) return tempC;
  return Math.min(BALANCE.comfortTempC, tempC + BALANCE.hideWarmthC);
}
