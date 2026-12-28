import {
  Mesh,
  RenderableComponent,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type SceneNode,
  type World,
} from '@naanouff/w3dts-core';
import { activityMark } from '../../gameView/activityMarks';
import type { PersonView } from '../../gameView/colonyView';
import { matteMaterial } from './materials';
import { applyMeshVisibility } from './meshVisibility';
import { spawnMesh } from './spawn';

const MARK_HEIGHT = 2.35;
const MARK_SCALE: [number, number, number] = [0.42, 0.78, 0.42];

export type ActivityMarkHandle = {
  nodes: SceneNode[];
};

export function spawnActivityMarks(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  count: number
): ActivityMarkHandle {
  const mesh = createMarkMesh();
  const nodes: SceneNode[] = [];
  for (let index = 0; index < count; index += 1) {
    const material = matteMaterial(resourceManager, `ActivityMark${index}`, [1, 1, 1], [0.35, 0.35, 0.35]);
    const node = spawnMesh(scene, world, resourceManager, `ActivityMark${index}`, mesh, material, {
      x: 0,
      y: 0,
      z: 0,
      scale: [0, 0, 0],
    });
    applyMeshVisibility(world, node, false);
    nodes.push(node);
  }
  return { nodes };
}

export function syncActivityMarks(
  world: World,
  resourceManager: ResourceManager,
  handle: ActivityMarkHandle,
  people: readonly PersonView[],
  entities: readonly number[],
  visible: readonly boolean[]
): void {
  people.forEach((person, index) => {
    const node = handle.nodes[index];
    const entity = entities[index];
    if (!node || entity === undefined) return;
    const mark = visible[index] ? activityMark(person.activity) : null;
    const markTransform = world.getComponent(node.entityId, TransformComponent);
    const personTransform = world.getComponent(entity, TransformComponent);
    if (!markTransform || !personTransform) return;
    if (!mark) {
      markTransform.scale[0] = 0;
      markTransform.scale[1] = 0;
      markTransform.scale[2] = 0;
      markTransform.updateLocalTransform();
      applyMeshVisibility(world, node, false);
      return;
    }
    const renderable = world.getComponent(node.entityId, RenderableComponent);
    if (renderable) {
      renderable.material = matteMaterial(
        resourceManager,
        `ActivityMark-${person.activity}`,
        mark.color,
        mark.color
      );
    }
    markTransform.position[0] = personTransform.position[0];
    markTransform.position[1] = personTransform.position[1] + MARK_HEIGHT;
    markTransform.position[2] = personTransform.position[2];
    markTransform.scale[0] = MARK_SCALE[0];
    markTransform.scale[1] = MARK_SCALE[1];
    markTransform.scale[2] = MARK_SCALE[2];
    markTransform.updateLocalTransform();
    applyMeshVisibility(world, node, true, false);
  });
}

const MARK_STRIDE = 20;

function createMarkMesh(): Mesh {
  const corners: Array<[number, number, number]> = [
    [-0.5, 0, -0.5],
    [0.5, 0, -0.5],
    [0.5, 1, -0.5],
    [-0.5, 1, -0.5],
    [-0.5, 0, 0.5],
    [0.5, 0, 0.5],
    [0.5, 1, 0.5],
    [-0.5, 1, 0.5],
  ];
  const vertices = new Float32Array(corners.length * MARK_STRIDE);
  for (const [index, corner] of corners.entries()) {
    const o = index * MARK_STRIDE;
    vertices[o] = corner[0];
    vertices[o + 1] = corner[1];
    vertices[o + 2] = corner[2];
    vertices[o + 7] = 0;
    vertices[o + 8] = 1;
    vertices[o + 9] = 0;
  }
  const indices = new Uint32Array([
    0, 1, 2, 0, 2, 3, 1, 5, 6, 1, 6, 2, 5, 4, 7, 5, 7, 6, 4, 0, 3, 4, 3, 7, 3, 2, 6, 3, 6, 7, 4, 5, 1,
    4, 1, 0,
  ]);
  return new Mesh(vertices, indices, 'activity-mark');
}
