import { matteMaterial } from '../../mocup/blockout/materials';
import { spawnMesh } from '../../mocup/blockout/spawn';
import { CINEMATIC_SETS, type CinematicSet } from '../sets';
import { hutWallsMesh, islandGroundMesh } from './islandMesh';
import type { StageContext } from './propStage';

/** Pose le sol et les murs de tous les îlots au chargement : changer de plan ne fige pas l’image. */
export function buildIslands(context: StageContext): void {
  for (const set of Object.values(CINEMATIC_SETS)) buildIsland(context, set);
}

function buildIsland({ scene, world, resourceManager }: StageContext, { island, origin, name }: CinematicSet): void {
  if (!island) return;
  const ground = matteMaterial(resourceManager, `set-${name}-ground`, island.color);
  spawnMesh(scene, world, resourceManager, `set-${name}-ground`, islandGroundMesh(name, island, origin), ground, { x: 0, y: 0, z: 0 });
  if (!island.walls) return;
  const material = matteMaterial(resourceManager, `set-${name}-walls`, island.walls.color, undefined, { doubleSided: true });
  spawnMesh(scene, world, resourceManager, `set-${name}-walls`, hutWallsMesh(name, island.walls, origin), material, { x: 0, y: 0, z: 0 });
}
