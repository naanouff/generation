import type { ResourceManager, Scene, World } from '@naanouff/w3dts-core';
import { matteMaterial } from '../../mocup/blockout/materials';
import { loadUploadedProp, propPlacement, type PropModelRef } from '../../mocup/blockout/propModels';
import { spawnMesh } from '../../mocup/blockout/spawn';
import { CINEMATIC_SETS, type CinematicSet, type PropModel } from '../sets';
import { hutWallsMesh, islandGroundMesh } from './islandMesh';

const PROP_FILES: Record<PropModel, PropModelRef> = {
  hut1: { id: 'r8-h1', url: '/models/r8-h1-hutte-gauche.glb' },
  hut2: { id: 'r8-h2', url: '/models/r8-h2-hutte-fond.glb' },
  hut3: { id: 'r8-h3', url: '/models/r8-h3-hutte-droite.glb' },
  fir: { id: 'r8-v8', url: '/models/r8-v8-sapin.glb' },
  winterTree: { id: 'r8-v12', url: '/models/r8-v12-arbre-hiver.glb' },
  tree: { id: 'r8-v1', url: '/models/r8-v1-arbre.glb' },
  bush: { id: 'r8-v2', url: '/models/r8-v2-buisson.glb' },
  boulder: { id: 'r8-r1', url: '/models/r8-r1-gros-bloc.glb' },
  bankRock: { id: 'r8-l3', url: '/models/r8-l3-rocher-rive.glb' },
  pebbles: { id: 'r8-r2', url: '/models/r8-r2-cailloux.glb' },
  hearth: { id: 'r8-f1', url: '/models/r8-f1-foyer.glb' },
  hides: { id: 'r8-s17', url: '/models/r8-s17-tas-peaux.glb' },
  stump: { id: 'r8-v15', url: '/models/r8-v15-souche.glb' },
};

export type IslandContext = { scene: Scene; world: World; resourceManager: ResourceManager; device: GPUDevice };

/** Pose tous les îlots de blocking d’un coup, au chargement : changer de plan ne fige pas l’image. */
export async function buildIslands(context: IslandContext): Promise<void> {
  await Promise.all(Object.values(CINEMATIC_SETS).map((set) => buildIsland(context, set)));
}

async function buildIsland(context: IslandContext, set: CinematicSet): Promise<void> {
  const { island, origin, name } = set;
  if (!island) return;
  const { scene, world, resourceManager, device } = context;
  const ground = matteMaterial(resourceManager, `set-${name}-ground`, island.color);
  spawnMesh(scene, world, resourceManager, `set-${name}-ground`, islandGroundMesh(name, island, origin), ground, { x: 0, y: 0, z: 0 });
  if (island.walls) {
    const material = matteMaterial(resourceManager, `set-${name}-walls`, island.walls.color, undefined, { doubleSided: true });
    spawnMesh(scene, world, resourceManager, `set-${name}-walls`, hutWallsMesh(name, island.walls, origin), material, { x: 0, y: 0, z: 0 });
  }
  await Promise.all(
    island.props.map(async (prop, index) => {
      const { parsed, mesh, material } = await loadUploadedProp(resourceManager, device, PROP_FILES[prop.model]);
      const place = propPlacement({
        groundY: island.height(prop.x, prop.z),
        minY: parsed.min[1]!,
        maxY: parsed.max[1]!,
        targetHeight: prop.height,
        x: origin.x + prop.x,
        z: origin.z + prop.z,
        yaw: prop.yaw,
      });
      spawnMesh(scene, world, resourceManager, `set-${name}-${prop.model}-${index}`, mesh, material, {
        ...place,
        scale: [place.scale, place.scale, place.scale],
      });
    })
  );
}
