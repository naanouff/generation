import type { Colony } from './colony';
import { assignedYield } from './production';
import {
  advanceConstruction as advanceSite,
  startConstruction as startSite,
} from './systems/buildings';

export function startConstruction(
  colony: Colony,
  kind: string,
  pose?: { x: number; z: number; yaw: number }
): Colony {
  return startSite(colony, kind, pose);
}

export function advanceConstruction(colony: Colony, dayFraction = 1): Colony {
  return advanceSite(colony, dayFraction, assignedYield(colony, 'building'));
}
