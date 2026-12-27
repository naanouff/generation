import type { Colony } from './colony';
import { assignedYield } from './production';
import {
  advanceConstruction as advanceSite,
  startConstruction as startSite,
} from './systems/buildings';

export function startConstruction(colony: Colony, kind: string): Colony {
  return startSite(colony, kind);
}

export function advanceConstruction(colony: Colony, dayFraction = 1): Colony {
  return advanceSite(colony, dayFraction, assignedYield(colony, 'building'));
}
