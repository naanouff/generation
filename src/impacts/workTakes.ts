import type { Shock } from './gestures';

/** Les prises de l’intro que les gestes reprennent. Une prise absente est remplacée par un bruit calculé. */
export const WORK_TAKES: Record<Shock, readonly string[]> = {
  axe: ['banque-baton.opus', 'banque-brindille.opus'],
  pick: ['banque-galet-1.opus', 'banque-galet-2.opus'],
  mallet: ['banque-fagot.opus', 'banque-baton.opus'],
  pluck: ['banque-etoffe-1.opus', 'banque-etoffe-2.opus'],
  uproot: ['banque-pas-terre-1.opus', 'banque-pas-terre-2.opus', 'banque-pas-terre-3.opus'],
  draw: ['banque-eau-glissade.opus', 'banque-truite-retombe.opus'],
  hook: ['banque-truite-sort.opus', 'banque-truite-retombe.opus'],
  fall: ['banque-fagot.opus'],
  crumble: ['banque-pierres-roulent.opus', 'banque-pierres-bougent.opus'],
};

export const WORK_SOUNDS: readonly string[] = [...new Set(Object.values(WORK_TAKES).flat())];
