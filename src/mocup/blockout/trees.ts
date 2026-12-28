import type { ResourceManager, Scene, World } from '@naanouff/w3dts-core';
import {
  loadUploadedProp,
  propPlacement,
  rockModel,
} from './propModels';
import { spawnMesh } from './spawn';
import { collectValleyRocks, spawnValleyTrees, type ValleyTreeHandle } from './valleyTrees';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export async function buildTreesAndRocks(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield
): Promise<ValleyTreeHandle> {
  const trees = await spawnValleyTrees(scene, world, resourceManager, device, field);

  const rock = await loadUploadedProp(resourceManager, device, rockModel());
  const rockWidth = Math.max(rock.parsed.max[0] - rock.parsed.min[0], 1e-5);
  const rockHeight = Math.max(rock.parsed.max[1] - rock.parsed.min[1], 1e-5);
  collectValleyRocks().forEach((item, index) => {
    const groundY = sampleValleyHeight(field, item.x, item.z);
    const targetWidth = Math.max(item.sx, item.sz) * item.scale;
    const pose = propPlacement({
      groundY,
      minY: rock.parsed.min[1],
      maxY: rock.parsed.max[1],
      targetHeight: targetWidth * (rockHeight / rockWidth),
      x: item.x,
      z: item.z,
      yaw: item.yaw,
    });
    spawnMesh(scene, world, resourceManager, `Rock${index}`, rock.mesh, rock.material, {
      x: pose.x,
      y: pose.y,
      z: pose.z,
      yaw: pose.yaw,
      scale: [pose.scale, pose.scale, pose.scale],
    });
  });
  return trees;
}
