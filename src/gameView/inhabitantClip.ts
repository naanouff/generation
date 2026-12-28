/** Clip fabriqué au chargement des corps : dormir à même le sol. */
export const SLEEP_CLIP = 'Sleep_Ground';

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
      return SLEEP_CLIP;
    case 'hunting':
      return input.aiming ? AIM_CLIP : null;
    case 'wood':
      return input.nodeKind ? 'coupe_arbre_hache' : null;
    case 'stone':
      return input.nodeKind ? 'Heavy_Hammer_Swing' : null;
    case 'building':
      return input.onSite ? 'Attack' : null;
    case 'water':
    case 'drying':
      return PICK_UP_CLIP;
    case 'gathering':
      if (!input.nodeKind) return null;
      return input.nodeKind === 'wild_carrot' ? 'Pull_Radish' : PICK_UP_CLIP;
    default:
      return null;
  }
}
