import { RESOURCE_NODE_DEFS, type ResourceNodeInstance } from './resourceNodes';
import { VALLEY } from './valley';

export function createValleyResourceNodes(): ResourceNodeInstance[] {
  return VALLEY.deposits.map((seed, index) => ({
    id: `node:${seed.kind}:${index}`,
    kind: seed.kind,
    position: { x: seed.x, z: seed.z },
    yaw: seed.yaw,
    scale: seed.scale ?? 1,
    farBank: seed.farBank ?? false,
    remaining: RESOURCE_NODE_DEFS[seed.kind].maxAmount * (seed.growth ?? 1),
    active: true,
    growth: seed.growth ?? 1,
    diedOn: null,
  }));
}
