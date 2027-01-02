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
    gain: `Bois et pierre : ${Math.round((BALANCE.polishedStoneYield - 1) * 100)} % de plus par journée. On peut défricher une terre`,
  },
  fishing: {
    name: 'Pêche',
    icon: 'fish',
    how: 'Envoyez à la Chasse : lièvre, biche et sanglier donnent un os. Le canard et l’eau de la rivière mènent à la berge',
    earned: `Le camp a gardé ${BALANCE.fishingBones} os et passé ${BALANCE.fishingBankDays} journées à la berge`,
    gain: `Envoyez à la Pêche : ${BALANCE.fishSummer} poissons par journée aux beaux jours, ${BALANCE.fishWinter} en hiver. Le poisson se gâte vite, mais se sèche`,
  },
  hides: {
    name: 'Peaux',
    icon: 'shirt',
    how: 'Envoyez à la Chasse : lièvre, biche et sanglier donnent une peau',
    earned: `Le camp a gardé ${BALANCE.hidesKept} peaux`,
    gain: `Bâtissez un atelier de couture, puis envoyez au Grattage et à la Couture : ${BALANCE.hidesPerOutfit} peaux font une tenue, ${BALANCE.outfitWarmthC} °C de plus au froid pour qui la porte, pendant ${BALANCE.outfitYears} ans`,
  },
};

export const CRAFT_LABELS: Record<Craft, string> = {
  wood: 'Bois coupé',
  stone: 'Pierre taillée',
  hides: 'Peaux gardées',
  bones: 'Os gardés',
  bankDays: 'Journées à la berge',
};
