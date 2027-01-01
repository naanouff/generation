/** Dormir sur le dos, à même le sol. */
export const SLEEP_CLIP = 'Sleep_Normally';

/** Poses fabriquées au chargement des corps : à genoux puis assis, avant de s’allonger ou de se relever. */
export const KNEEL_CLIP = 'Kneel';
export const SIT_CLIP = 'Sit_Ground';

/** Tenir la ligne, puis ferrer : geste fabriqué au chargement des corps. */
export const FISH_CLIP = 'Fish_Rod';

export const AIM_CLIP = 'Archery_Shot';

const PICK_UP_CLIP = 'Collect_Object';

export function workClipFor(input: {
  activity: string;
  nodeKind: string | null;
  aiming?: boolean;
  onSite?: boolean;
}): string | null {
  switch (input.activity) {
    case 'sleep':
    case 'ill':
      return SLEEP_CLIP;
    case 'hunting':
      return input.aiming ? AIM_CLIP : null;
    case 'wood':
      return input.nodeKind ? 'coupe_arbre_hache' : null;
    case 'stone':
      return input.nodeKind ? 'Heavy_Hammer_Swing' : null;
    case 'building':
      return input.onSite ? 'Attack' : null;
    case 'fishing':
      return FISH_CLIP;
    case 'water':
    case 'drying':
    case 'scraping':
    case 'sewing':
    case 'care':
      return PICK_UP_CLIP;
    case 'gathering':
      if (!input.nodeKind) return null;
      return input.nodeKind === 'wild_carrot' ? 'Pull_Radish' : PICK_UP_CLIP;
    default:
      return null;
  }
}
