import { BALANCE } from '../balance';

/** Un travail compté depuis le premier jour. */
export type Craft = 'wood' | 'stone' | 'hides' | 'bones' | 'bankDays';
export type KnowledgeId = 'polishedStone' | 'fishing' | 'hides';

export type KnowledgeDef = {
  readonly id: KnowledgeId;
  /** Le travail qui l’ouvre, avec ce que le camp sait déjà faire. */
  readonly needs: Partial<Record<Craft, number>>;
};

export type KnowledgeState = {
  readonly work: Record<Craft, number>;
  /** Le jour où chaque savoir s’est ouvert. */
  readonly opened: Partial<Record<KnowledgeId, number>>;
};

export const KNOWLEDGE_DEFS: Record<KnowledgeId, KnowledgeDef> = {
  polishedStone: {
    id: 'polishedStone',
    needs: { wood: BALANCE.polishedStoneWood, stone: BALANCE.polishedStoneStone },
  },
  fishing: { id: 'fishing', needs: { bones: BALANCE.fishingBones, bankDays: BALANCE.fishingBankDays } },
  hides: { id: 'hides', needs: { hides: BALANCE.hidesKept } },
};

export function startingKnowledge(): KnowledgeState {
  return { work: { wood: 0, stone: 0, hides: 0, bones: 0, bankDays: 0 }, opened: {} };
}
