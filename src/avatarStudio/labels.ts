import type { Expression, FaceControl } from '../avatar/face';
import type { Avatar } from '../avatar/traits';
import type { Beard, Haircut } from '../avatar/hairdo';
import type { Outfit } from '../avatar/outfit';
import type { Form } from '../avatar/shape';
import type { InhabitantBody } from '../mocup/layout';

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
  'corps-awa': 'Awa',
  'corps-tor': 'Tor',
};

export const TRAIT_LABELS: Record<keyof Avatar, { name: string; low: string; high: string }> = {
  skin: { name: 'Peau', low: 'claire', high: 'foncée' },
  hair: { name: 'Cheveux', low: 'noirs', high: 'blonds' },
  red: { name: 'Roux', low: 'aucun', high: 'vif' },
  eyes: { name: 'Yeux', low: 'foncés', high: 'bleus' },
  stature: { name: 'Taille', low: 'petite', high: 'grande' },
};

export const FORM_LABELS: Record<Form, { name: string; low: string; high: string }> = {
  build: { name: 'Corpulence', low: 'mince', high: 'forte' },
  belly: { name: 'Ventre', low: 'creux', high: 'rond' },
  shoulders: { name: 'Épaules', low: 'fines', high: 'larges' },
  hips: { name: 'Hanches', low: 'étroites', high: 'larges' },
  jaw: { name: 'Mâchoire', low: 'étroite', high: 'large' },
  cheeks: { name: 'Joues', low: 'creuses', high: 'rondes' },
  chin: { name: 'Menton', low: 'court', high: 'long' },
  nose: { name: 'Nez', low: 'petit', high: 'grand' },
};

export const HAIRCUT_LABELS: Record<Haircut | 'shaved', string> = {
  'cheveux-queue': 'Queue basse',
  'cheveux-bataille': 'En bataille',
  shaved: 'Crâne rasé',
};

export const BEARD_LABELS: Record<Beard | 'none' | 'stubble', string> = {
  none: 'Aucune',
  stubble: 'Trois jours',
  'barbe-courte': 'Courte',
};

export const OUTFIT_LABELS: Record<Outfit, string> = {
  bare: 'Sans vêtement',
  winter: 'Hiver',
  summer: 'Été',
  travel: 'Voyage',
};

export const EXPRESSION_LABELS: Record<Expression, string> = {
  neutral: 'Neutre',
  weary: 'Fatigue',
  blowing: 'Souffle',
  sad: 'Tristesse',
  worried: 'Inquiétude',
  attentive: 'Attention',
  surprised: 'Surprise',
  determined: 'Décision',
  angry: 'Colère',
  relieved: 'Soulagement',
  happy: 'Joie',
};

/** Les voix d’essai. Une autre voix installée se montre sous son nom de fichier. */
export const VOICE_LABELS: Readonly<Record<string, string>> = {
  'es_ES-davefx-medium': 'Homme 1',
  'es_MX-ald-medium': 'Homme 2',
  'es_ES-sharvard-medium#M': 'Homme 3',
  'es_ES-sharvard-medium#F': 'Femme 1',
  'es_MX-claude-high': 'Femme 2',
};

export const SHAPE_LABELS: Record<FaceControl, string> = {
  blink: 'Paupières',
  squint: 'Yeux plissés',
  browsUp: 'Sourcils levés',
  browsDown: 'Sourcils froncés',
  browsSad: 'Sourcils tristes',
  smile: 'Sourire',
  frown: 'Coins baissés',
  mouthRound: 'Bouche ronde',
  jawOpen: 'Mâchoire',
  tongueUp: 'Langue levée',
};
