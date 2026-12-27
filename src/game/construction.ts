import { BALANCE } from './balance';
import type { BuildingKind, Colony } from './colony';
import { assignedYield } from './production';

export function startConstruction(colony: Colony, kind: BuildingKind): Colony {
  if (colony.outcome !== 'playing' || colony.site) return colony;
  if (kind === 'hut' && colony.hutCount >= BALANCE.maxHuts) return colony;
  if (kind === 'dryer' && colony.dryerBuilt) return colony;

  const wood = kind === 'hut' ? BALANCE.hutWood : BALANCE.dryerWood;
  const required = kind === 'hut' ? BALANCE.hutPoints : BALANCE.dryerPoints;
  if (colony.stocks.wood < wood) return colony;

  return {
    ...colony,
    stocks: { ...colony.stocks, wood: colony.stocks.wood - wood },
    site: { kind, points: 0, required },
  };
}

export function advanceConstruction(colony: Colony, dayFraction = 1): Colony {
  if (!colony.site || dayFraction <= 0) return colony;
  const points =
    colony.site.points + assignedYield(colony, 'building') * BALANCE.buildPointPerYield * dayFraction;
  if (points + 1e-9 < colony.site.required) {
    return { ...colony, site: { ...colony.site, points } };
  }
  if (colony.site.kind === 'hut') {
    return { ...colony, hutCount: colony.hutCount + 1, site: null };
  }
  return { ...colony, dryerBuilt: true, site: null };
}
