export function workClipFor(input: {
  activity: string;
  nodeKind: string | null;
}): string | null {
  if (input.activity === 'wood') return 'Attack';
  if (input.activity !== 'gathering') return null;
  if (input.nodeKind === 'wild_carrot') return 'Pull_Radish';
  if (input.nodeKind === 'berry_bush' || input.nodeKind === 'mushroom_patch') return 'Collect_Object';
  return null;
}
