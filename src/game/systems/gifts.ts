import type { Colony } from '../colony';
import type { EventSink } from '../kernel/events';
import { CAMP_POINTS } from '../model/campPreset';
import { STRUCTURE_DEFS, type ConstructibleContract } from '../model/structures';
import { issueStructureId } from './buildings';
import { knows } from './knowledge';
import { placementTerrain, standsInWater, validateStructurePlacement, type PlacementPose } from './placement';

type Gift = NonNullable<ConstructibleContract['gift']>;

const SEARCH_REACH = 14;
const SEARCH_STEP = 0.5;
const SEARCH_TURNS = 16;

/** Un savoir acquis dresse ses ateliers, sans coût ni chantier. Une partie plus ancienne les reçoit à la reprise. */
export function giveWorkshops(colony: Colony, emit: EventSink['emit'] = () => undefined): Colony {
  if (colony.outcome !== 'playing') return colony;
  let next = colony;
  for (const { kind, constructible } of Object.values(STRUCTURE_DEFS)) {
    const gift = constructible?.gift;
    if (!gift || !knows(next, gift.from)) continue;
    const present = next.structures.find((structure) => structure.kind === kind);
    if (present?.state === 'standing') {
      if (constructible.inWater) next = moveIntoWater(next, present, constructible.inWater, gift);
      continue;
    }
    if (present) {
      const { buildPoints: _, ...site } = present;
      next = { ...next, structures: next.structures.map((entry) => (entry === present ? { ...site, state: 'standing' } : entry)) };
      continue;
    }
    const pose = freePose(next, kind, gift);
    if (!pose) continue;
    const issued = issueStructureId(next, kind);
    next = {
      ...issued.colony,
      structures: [
        ...issued.colony.structures,
        { id: issued.id, kind, position: { x: pose.x, z: pose.z }, yaw: pose.yaw, state: 'standing' },
      ],
    };
    emit({ type: 'workshopGiven', structureId: issued.id, kind, from: gift.from, day: next.day });
  }
  return next;
}

/** Une partie plus ancienne avait le poste de pêche dans l’herbe : il rejoint la rivière. */
function moveIntoWater(
  colony: Colony,
  stand: Colony['structures'][number],
  inWater: NonNullable<ConstructibleContract['inWater']>,
  gift: Gift
): Colony {
  if (standsInWater(placementTerrain(), inWater, stand.position)) return colony;
  const others = colony.structures.filter((entry) => entry !== stand);
  const pose = freePose({ ...colony, structures: others }, stand.kind, gift);
  if (!pose) return colony;
  const moved = { ...stand, position: { x: pose.x, z: pose.z }, yaw: pose.yaw };
  return { ...colony, structures: colony.structures.map((entry) => (entry === stand ? moved : entry)) };
}

/** Le premier endroit libre en s’écartant du point voulu : le joueur a pu bâtir dessus. */
export function freePose(
  colony: Colony,
  kind: string,
  { near, yaw }: Pick<Gift, 'near' | 'yaw'>,
  reach = SEARCH_REACH
): PlacementPose | null {
  const terrain = placementTerrain();
  for (let radius = 0; radius <= reach; radius += SEARCH_STEP) {
    for (let turn = 0; turn < (radius === 0 ? 1 : SEARCH_TURNS); turn += 1) {
      const angle = (turn / SEARCH_TURNS) * Math.PI * 2;
      const x = near.x + Math.cos(angle) * radius;
      const z = near.z + Math.sin(angle) * radius;
      const pose = { x, z, yaw: yaw ?? Math.atan2(CAMP_POINTS.fire.x - x, CAMP_POINTS.fire.z - z) };
      if (validateStructurePlacement(colony, terrain, kind, pose).ok) return pose;
    }
  }
  return null;
}
