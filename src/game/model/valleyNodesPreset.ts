import { RESOURCE_NODE_DEFS, type ResourceNodeInstance, type ResourceNodeKind } from './resourceNodes';

type NodeSeed = {
  kind: ResourceNodeKind;
  x: number;
  z: number;
  yaw: number;
};

const CAMP_BANK_NODES: readonly NodeSeed[] = [
  { kind: 'broadleaf_tree', x: 18.4, z: -12.2, yaw: 0.3 },
  { kind: 'fir_tree', x: 21.1, z: -9.4, yaw: 1.1 },
  { kind: 'broadleaf_tree', x: 16.8, z: -6.1, yaw: 2.0 },
  { kind: 'fir_tree', x: 22.6, z: -4.8, yaw: 0.7 },
  { kind: 'broadleaf_tree', x: 19.2, z: -1.6, yaw: 1.6 },
  { kind: 'fir_tree', x: 23.4, z: 1.2, yaw: 2.4 },
  { kind: 'broadleaf_tree', x: 17.5, z: 3.8, yaw: 0.2 },
  { kind: 'fir_tree', x: 21.8, z: 6.1, yaw: 1.4 },
  { kind: 'broadleaf_tree', x: 18.9, z: 9.4, yaw: 2.7 },
  { kind: 'fir_tree', x: 22.2, z: 12.1, yaw: 0.9 },
  { kind: 'broadleaf_tree', x: 15.6, z: 14.6, yaw: 1.8 },
  { kind: 'fir_tree', x: 19.8, z: 16.8, yaw: 0.5 },
  { kind: 'broadleaf_tree', x: 24.1, z: -14.6, yaw: 2.2 },
  { kind: 'fir_tree', x: 25.4, z: 8.2, yaw: 1.3 },
  { kind: 'broadleaf_tree', x: 14.8, z: -15.4, yaw: 0.8 },
  { kind: 'fir_tree', x: 26.2, z: -2.4, yaw: 2.9 },
  { kind: 'berry_bush', x: 12.4, z: -8.6, yaw: 0.4 },
  { kind: 'berry_bush', x: 13.8, z: -3.2, yaw: 1.2 },
  { kind: 'berry_bush', x: 12.1, z: 2.6, yaw: 2.1 },
  { kind: 'berry_bush', x: 14.2, z: 7.4, yaw: 0.6 },
  { kind: 'berry_bush', x: 11.6, z: 11.8, yaw: 1.7 },
  { kind: 'berry_bush', x: 15.1, z: -12.8, yaw: 2.5 },
  { kind: 'berry_bush', x: 13.3, z: 15.2, yaw: 0.9 },
  { kind: 'mushroom_patch', x: 17.2, z: -10.4, yaw: 0.3 },
  { kind: 'mushroom_patch', x: 20.4, z: -7.1, yaw: 1.5 },
  { kind: 'mushroom_patch', x: 16.4, z: 1.1, yaw: 2.2 },
  { kind: 'mushroom_patch', x: 19.6, z: 5.2, yaw: 0.8 },
  { kind: 'mushroom_patch', x: 17.8, z: 11.6, yaw: 1.9 },
  { kind: 'mushroom_patch', x: 21.3, z: 14.2, yaw: 2.6 },
  { kind: 'wild_carrot', x: 9.8, z: -6.4, yaw: 0.2 },
  { kind: 'wild_carrot', x: 10.6, z: -1.8, yaw: 1.1 },
  { kind: 'wild_carrot', x: 9.4, z: 4.2, yaw: 2.0 },
  { kind: 'wild_carrot', x: 11.2, z: 8.8, yaw: 0.7 },
  { kind: 'wild_carrot', x: 8.9, z: 13.1, yaw: 1.6 },
  { kind: 'wild_carrot', x: 10.1, z: -11.2, yaw: 2.4 },
  { kind: 'stone_boulder', x: 8.6, z: -14.8, yaw: 0.4 },
  { kind: 'stone_outcrop', x: 12.8, z: 17.4, yaw: 1.3 },
  { kind: 'stone_boulder', x: 25.8, z: 4.6, yaw: 2.1 },
  { kind: 'stone_outcrop', x: 7.9, z: 6.6, yaw: 0.5 },
  { kind: 'stone_boulder', x: 26.4, z: -8.1, yaw: 1.8 },
  { kind: 'stone_outcrop', x: 14.6, z: -17.2, yaw: 2.7 },
  { kind: 'stone_boulder', x: 23.7, z: 17.6, yaw: 0.9 },
  { kind: 'nest', x: 10.4, z: 6.2, yaw: 0.4 },
  { kind: 'nest', x: 11.8, z: -4.6, yaw: 1.9 },
  { kind: 'nest', x: 7.2, z: 16.2, yaw: 2.6 },
  { kind: 'nest', x: 11.4, z: -14.2, yaw: 1.2 },
];

export function createValleyResourceNodes(): ResourceNodeInstance[] {
  return CAMP_BANK_NODES.map((seed, index) => ({
    id: `node:${seed.kind}:${index}`,
    kind: seed.kind,
    position: { x: seed.x, z: seed.z },
    yaw: seed.yaw,
    scale: 1,
    remaining: RESOURCE_NODE_DEFS[seed.kind].maxAmount,
    active: true,
  }));
}
