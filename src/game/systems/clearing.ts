import { BALANCE } from '../balance';
import { seasonForDay } from '../clock';
import { addStock, stocksOf, type Colony } from '../colony';
import type { StructureInstance } from '../model/campPreset';
import { isTree } from '../model/plants';
import { nodeIsHarvestable, resourceNodeDef, type ResourceNodeInstance } from '../model/resourceNodes';
import { structureDef } from '../model/structures';
import { countCraft } from './knowledge';
import { countInValley } from './valleyTally';

/** Vrai sur une terre qu’on défriche ou déjà défrichée : rien n’y pousse plus. */
export function onClearedGround(colony: Colony, node: Pick<ResourceNodeInstance, 'kind' | 'position'>): boolean {
  return colony.structures.some((structure) => clearsUnder(structure, node));
}

/** Abat une plante par demi-journée de défrichage, la plus proche du centre d’abord, et tout le reste à la fin. */
export function clearPlants(colony: Colony, site: StructureInstance, from: number, to: number, required: number): Colony {
  const steps = Math.floor(to / BALANCE.clearingFellEvery + 1e-9) - Math.floor(from / BALANCE.clearingFellEvery + 1e-9);
  const done = to + 1e-9 >= required;
  if (steps <= 0 && !done) return colony;
  const awayFrom = ({ position }: ResourceNodeInstance): number =>
    Math.hypot(position.x - site.position.x, position.z - site.position.z);
  const under = plantsUnder(colony, site.kind, site.position).sort((left, right) =>
    awayFrom(left) - awayFrom(right)
  );
  return (done ? under : under.slice(0, steps)).reduce((next, plant) => {
    const felled = fellPlant(next, plant);
    return isTree(plant.kind) ? { ...felled, resourceNodes: [...felled.resourceNodes, stumpOf(plant)] } : felled;
  }, colony);
}

/** Ce qui reste d’un arbre abattu. */
export function stumpOf(tree: ResourceNodeInstance): ResourceNodeInstance {
  return { ...tree, kind: 'stump', remaining: 0, growth: 1, diedOn: null };
}

/** Une souche tient tant que la terre où l’arbre poussait reste défrichée. */
export function keepsStump(colony: Colony, { position }: ResourceNodeInstance): boolean {
  return onClearedGround(colony, { kind: 'fir_tree', position });
}

/** On ne sème pas entre les souches : elles s’arrachent au premier sillon. */
export function pullStumps(colony: Colony): Colony {
  const resourceNodes = colony.resourceNodes.filter((node) => node.kind !== 'stump' || !keepsStump(colony, node));
  return resourceNodes.length === colony.resourceNodes.length ? colony : { ...colony, resourceNodes };
}

/** Les plantes que l’ouvrage `kind` abattrait à cet endroit. */
export function plantsUnder(colony: Colony, kind: string, { x, z }: { x: number; z: number }): ResourceNodeInstance[] {
  return colony.resourceNodes.filter((node) => node.kind !== 'stump' && clearsUnder({ kind, position: { x, z } }, node));
}

function clearsUnder({ kind, position }: Pick<StructureInstance, 'kind' | 'position'>, node: Pick<ResourceNodeInstance, 'kind' | 'position'>): boolean {
  const contract = structureDef(kind)?.constructible;
  if (!contract?.clearsGround) return false;
  const reach = contract.footprintRadius + resourceNodeDef(node.kind).footprintRadius;
  return Math.hypot(position.x - node.position.x, position.z - node.position.z) < reach;
}

/** Ce qui se récolte va à la réserve, dans la limite de sa place. */
export function fellPlant(colony: Colony, node: ResourceNodeInstance): Colony {
  const { resource } = resourceNodeDef(node.kind);
  let next: Colony = {
    ...colony,
    resourceNodes: colony.resourceNodes.filter(({ id }) => id !== node.id),
    priorityNodeId: colony.priorityNodeId === node.id ? null : colony.priorityNodeId,
  };
  if (nodeIsHarvestable(node, seasonForDay(colony.day))) next = addStock(next, resource, node.remaining);
  if (!isTree(node.kind)) return next;
  const brought = countCraft(next, 'wood', stocksOf(next).wood - stocksOf(colony).wood);
  return node.diedOn === null ? countInValley(brought, 'treesFelled') : brought;
}
