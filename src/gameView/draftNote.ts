import type { Colony } from '../game/colony';
import type { ResourceNodeKind } from '../game/model/resourceNodes';
import { plantsUnder } from '../game/systems/clearing';
import type { BuildDraft } from './buildPlacement';
import { landRadius } from './landRing';

const PLANTS: ReadonlyArray<{ kinds: readonly ResourceNodeKind[]; one: string; many: string }> = [
  { kinds: ['broadleaf_tree', 'fir_tree'], one: 'arbre', many: 'arbres' },
  { kinds: ['berry_bush'], one: 'buisson à baies', many: 'buissons à baies' },
  { kinds: ['wild_carrot'], one: 'carotte sauvage', many: 'carottes sauvages' },
  { kinds: ['mushroom_patch'], one: 'coin à champignons', many: 'coins à champignons' },
  { kinds: ['nest'], one: 'nid', many: 'nids' },
];

/** Dit avant de valider : pourquoi l’endroit est refusé, ou ce que le défrichage y supprimerait pour de bon. */
export function draftNote(colony: Colony, draft: (BuildDraft & { refusal?: string }) | null): string | null {
  if (draft?.refusal) return `Impossible ici : ${draft.refusal}`;
  if (!draft || !landRadius(draft.kind)) return null;
  const under = plantsUnder(colony, draft.kind, draft);
  const lost = PLANTS.flatMap(({ kinds, one, many }) => {
    const count = under.filter(({ kind }) => kinds.includes(kind)).length;
    return count > 0 ? [`${count} ${count > 1 ? many : one}`] : [];
  });
  return lost.length > 0 ? `Disparaît : ${lost.join(', ')}` : 'Aucune plante à perdre ici';
}
