import { BALANCE } from '../game/balance';
import type { Craft, KnowledgeId } from '../game/model/knowledge';

export const KNOWLEDGE_LABELS: Record<KnowledgeId, { name: string; icon: string; gain: string }> = {
  polishedStone: {
    name: 'Pierre polie',
    icon: 'axe',
    gain: `Bois et pierre : ${Math.round((BALANCE.polishedStoneYield - 1) * 100)} % de plus par journée`,
  },
  hides: {
    name: 'Peaux',
    icon: 'shirt',
    gain: `Chacun se couvre : ${BALANCE.hideWarmthC} °C de plus quand il fait froid`,
  },
};

export const CRAFT_LABELS: Record<Craft, string> = {
  wood: 'Bois coupé',
  stone: 'Pierre taillée',
  hides: 'Peaux gardées',
};
