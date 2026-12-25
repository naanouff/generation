import {
  PrimitiveFactory,
  SceneNode,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { CAMP, type InhabitantLayout } from '../layout';
import { PALETTE } from '../palette';
import { matteMaterial } from './materials';
import { applyPose, spawnMesh } from './spawn';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export function buildInhabitants(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield
): void {
  CAMP.inhabitants.forEach((person, index) => {
    spawnInhabitant(scene, world, resourceManager, field, person, index);
  });
}

function spawnInhabitant(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield,
  person: InhabitantLayout,
  index: number
): void {
  const ground = sampleValleyHeight(field, person.x, person.z);
  const root = new SceneNode(`Inhabitant${index}`, world);
  scene.add(root);
  applyPose(world, root, { x: person.x, y: ground, z: person.z, yaw: person.yaw });

  const scale = person.role === 'child' ? 0.72 : 1;
  const cloth = matteMaterial(resourceManager, `Cloth${index}`, person.cloth);
  const skin = matteMaterial(resourceManager, 'Skin', PALETTE.skin);
  const wood = matteMaterial(resourceManager, 'ToolWood', PALETTE.wood);

  addPart(root, world, resourceManager, `Body${index}`, PrimitiveFactory.createCapsule(0.22 * scale, 0.85 * scale, 16, 4, 6), cloth, {
    x: 0,
    y: 0,
    z: 0,
  });
  addPart(root, world, resourceManager, `Head${index}`, PrimitiveFactory.createSphere(0.2 * scale, 16, 16), skin, {
    x: 0,
    y: 0.98 * scale,
    z: 0,
  });
  addPart(root, world, resourceManager, `Hair${index}`, PrimitiveFactory.createSphere(0.16 * scale, 12, 12), wood, {
    x: 0,
    y: 1.1 * scale,
    z: -0.02,
    scale: [1.05, 0.7, 1.05],
  });

  const tool = toolFor(person.role);
  addPart(root, world, resourceManager, `Tool${index}`, tool.mesh, wood, tool.pose(scale));
}

function addPart(
  parent: SceneNode,
  world: World,
  resourceManager: ResourceManager,
  name: string,
  mesh: ReturnType<typeof PrimitiveFactory.createSphere>,
  material: ReturnType<typeof matteMaterial>,
  pose: { x: number; y: number; z: number; scale?: readonly [number, number, number] }
): void {
  resourceManager.uploadMesh(mesh);
  const node = new SceneNode(name, world, mesh, material);
  parent.add(node);
  applyPose(world, node, pose);
}

function toolFor(role: InhabitantLayout['role']): {
  mesh: ReturnType<typeof PrimitiveFactory.createCylinder>;
  pose: (scale: number) => { x: number; y: number; z: number; yaw?: number };
} {
  if (role === 'hunter') {
    return {
      mesh: PrimitiveFactory.createCylinder(0.03, 0.03, 1.1, 8, 1),
      pose: (scale) => ({ x: 0.28 * scale, y: 0.7 * scale, z: 0.1, yaw: 0.2 }),
    };
  }
  if (role === 'woodcarrier') {
    return {
      mesh: PrimitiveFactory.createCylinder(0.08, 0.08, 0.9, 10, 1),
      pose: (scale) => ({ x: 0.05, y: 0.95 * scale, z: 0.22 * scale, yaw: 1.4 }),
    };
  }
  if (role === 'gatherer') {
    return {
      mesh: PrimitiveFactory.createCylinder(0.16, 0.12, 0.22, 12, 1),
      pose: (scale) => ({ x: 0.28 * scale, y: 0.45 * scale, z: 0.12 }),
    };
  }
  return {
    mesh: PrimitiveFactory.createCylinder(0.04, 0.04, 0.7, 8, 1),
    pose: (scale) => ({ x: 0.26 * scale, y: 0.62 * scale, z: 0.08 }),
  };
}

export function inhabitantCount(): number {
  return CAMP.inhabitants.length;
}
