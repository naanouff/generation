import type { Expression, FaceShape } from '../avatar/face';
import type { Avatar } from '../avatar/traits';
import type { InhabitantBody, InhabitantDress } from '../mocup/layout';

export const BODY_LABELS: Record<InhabitantBody, string> = {
  'corps-f-adulte': 'Femme adulte',
  'corps-h-adulte': 'Homme adulte',
  'corps-f-adolescente': 'Adolescente',
  'corps-h-adolescent': 'Adolescent',
  'corps-f-enfant': 'Fille',
  'corps-h-enfant': 'Garçon',
  'corps-f-ancienne': 'Ancienne',
  'corps-h-ancien': 'Ancien',
  'corps-f-passante': 'Voyageuse',
  'corps-h-passant': 'Voyageur',
};

export const TRAIT_LABELS: Record<keyof Avatar, { name: string; low: string; high: string }> = {
  skin: { name: 'Peau', low: 'claire', high: 'foncée' },
  hair: { name: 'Cheveux', low: 'noirs', high: 'blonds' },
  red: { name: 'Roux', low: 'aucun', high: 'vif' },
  stature: { name: 'Taille', low: 'petite', high: 'grande' },
};

export const DRESS_LABELS: Record<InhabitantDress, string> = {
  everyday: 'Tous les jours',
  winter: 'Hiver',
  summer: 'Été',
};

export const EXPRESSION_LABELS: Record<Expression, string> = {
  neutral: 'Neutre',
  weary: 'Fatigue',
  sad: 'Tristesse',
  worried: 'Inquiétude',
  attentive: 'Attention',
  surprised: 'Surprise',
  determined: 'Décision',
  angry: 'Colère',
  relieved: 'Soulagement',
  happy: 'Joie',
};

export const SHAPE_LABELS: Record<FaceShape, string> = {
  blink: 'Paupières',
  squint: 'Yeux plissés',
  browsUp: 'Sourcils levés',
  browsDown: 'Sourcils froncés',
  browsSad: 'Sourcils tristes',
  smile: 'Sourire',
  frown: 'Coins baissés',
  mouthOpen: 'Bouche ouverte',
};
