/** Clip fabriqué au chargement des corps : dormir à même le sol. */
export const SLEEP_CLIP = 'Sleep_Ground';

export const AIM_CLIP = 'Archery_Shot';

export function workClipFor(input: {
  activity: string;
  nodeKind: string | null;
  aiming?: boolean;
}): string | null {
  if (input.activity === 'sleep') return SLEEP_CLIP;
  if (input.activity === 'hunting') return input.aiming ? AIM_CLIP : null;
  if (input.activity === 'wood') return 'Attack';
  if (input.activity !== 'gathering') return null;
  if (input.nodeKind === 'wild_carrot') return 'Pull_Radish';
  if (input.nodeKind === 'berry_bush' || input.nodeKind === 'mushroom_patch') return 'Collect_Object';
  return null;
}
