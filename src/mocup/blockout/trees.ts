import {
  PrimitiveFactory,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { ROCKS, TREES } from '../layout';
import { PALETTE } from '../palette';
import { matteMaterial } from './materials';
import { spawnMesh } from './spawn';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export function buildTreesAndRocks(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield
): void {
  const trunkMesh = PrimitiveFactory.createCylinder(0.18, 0.24, 1.6, 16, 1);
  const crownMesh = PrimitiveFactory.createSphere(1.15, 18, 18);
  const rockMesh = PrimitiveFactory.createSphere(1, 16, 16);
  const bark = matteMaterial(resourceManager, 'Bark', PALETTE.bark);
  const foliage = matteMaterial(resourceManager, 'Foliage', PALETTE.foliage);
  const stone = matteMaterial(resourceManager, 'Stone', PALETTE.stone);

  TREES.forEach((tree, index) => {
    const y = sampleValleyHeight(field, tree.x, tree.z);
    spawnMesh(scene, world, resourceManager, `TreeTrunk${index}`, trunkMesh, bark, {
      x: tree.x,
      y: y + 0.8 * tree.scale,
      z: tree.z,
      scale: [tree.scale, tree.scale, tree.scale],
    });
    spawnMesh(scene, world, resourceManager, `TreeCrown${index}`, crownMesh, foliage, {
      x: tree.x,
      y: y + 2.15 * tree.scale,
      z: tree.z,
      scale: [tree.scale, tree.scale * 0.9, tree.scale],
    });
  });

  ROCKS.forEach((rock, index) => {
    const y = sampleValleyHeight(field, rock.x, rock.z);
    spawnMesh(scene, world, resourceManager, `Rock${index}`, rockMesh, stone, {
      x: rock.x,
      y: y + rock.sy * 0.45,
      z: rock.z,
      scale: [rock.sx, rock.sy, rock.sz],
    });
  });
}
