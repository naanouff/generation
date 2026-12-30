import { BALANCE } from '../game/balance';
import type { Craft, KnowledgeId } from '../game/model/knowledge';

type KnowledgeLabel = {
  name: string;
  icon: string;
  gain: string;
  /** Ce que le joueur doit faire faire. */
  how: string;
  /** Le travail accompli, dit quand le savoir s’ouvre. */
  earned: string;
};

export const KNOWLEDGE_LABELS: Record<KnowledgeId, KnowledgeLabel> = {
  polishedStone: {
    name: 'Pierre polie',
    icon: 'axe',
    how: 'Envoyez au Bois et à la Pierre',
    earned: `Le camp a coupé ${BALANCE.polishedStoneWood} bois et taillé ${BALANCE.polishedStoneStone} pierres`,
    gain: `Bois et pierre : ${Math.round((BALANCE.polishedStoneYield - 1) * 100)} % de plus par journée`,
  },
  hides: {
    name: 'Peaux',
    icon: 'shirt',
    how: 'Envoyez à la Chasse : lièvre, biche et sanglier donnent une peau',
    earned: `Le camp a gardé ${BALANCE.hidesKept} peaux`,
    gain: `Chacun se couvre : ${BALANCE.hideWarmthC} °C de plus quand il fait froid`,
  },
};

export const CRAFT_LABELS: Record<Craft, string> = {
  wood: 'Bois coupé',
  stone: 'Pierre taillée',
  hides: 'Peaux gardées',
};
