import {
  Mesh,
  type ResourceManager,
  type Scene,
  type SceneNode,
  type World,
} from '@naanouff/w3dts-core';
import { JOBS, type Job } from '../../game/colony';
import { activityMark } from '../../gameView/activityMarks';
import { jobPostPoint } from '../../gameView/jobPosts';
import { matteMaterial } from '../blockout/materials';
import { spawnMesh } from '../blockout/spawn';
import { sampleValleyHeight, type ValleyHeightfield } from '../blockout/valleyHeight';

const POST_SCALE: [number, number, number] = [1.15, 0.08, 1.15];
const MARK_MATERIAL = { doubleSided: true } as const;

export type SelectionMarkHandle = {
  posts: Record<Job, SceneNode>;
};

export function spawnSelectionMarks(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield
): SelectionMarkHandle {
  const mesh = createDiscMesh();
  const posts = {} as Record<Job, SceneNode>;
  for (const job of JOBS) {
    const color = activityMark(job)?.color ?? [0.7, 0.7, 0.7];
    const point = jobPostPoint(job);
    posts[job] = spawnMesh(
      scene,
      world,
      resourceManager,
      `JobPost-${job}`,
      mesh,
      matteMaterial(resourceManager, `JobPost-${job}`, color, color, MARK_MATERIAL),
      {
        x: point.x,
        y: sampleValleyHeight(field, point.x, point.z) + 0.04,
        z: point.z,
        scale: POST_SCALE,
      }
    );
  }
  return { posts };
}

const MARK_STRIDE = 20;

export function createDiscMesh(): Mesh {
  const segments = 16;
  const corners: Array<[number, number, number]> = [[0, 0, 0]];
  for (let index = 0; index <= segments; index += 1) {
    const angle = (index / segments) * Math.PI * 2;
    corners.push([Math.cos(angle) * 0.5, 0, Math.sin(angle) * 0.5]);
  }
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
  const indices: number[] = [];
  for (let index = 1; index <= segments; index += 1) {
    indices.push(0, index, index + 1);
  }
  return new Mesh(vertices, new Uint32Array(indices), 'selection-disc');
}
