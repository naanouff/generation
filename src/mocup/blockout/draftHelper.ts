import {
  Mesh,
  RenderableComponent,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type SceneNode,
  type World,
} from '@naanouff/w3dts-core';
import { draftHelperRadius, type BuildDraft } from '../../gameView/buildPlacement';
import { landRadius } from '../../gameView/landRing';
import { matteMaterial } from './materials';
import { applyMeshVisibility } from './meshVisibility';
import { applyPose, spawnMesh } from './spawn';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

const HELPER_LIFT = 0.08;
const MESH_STRIDE = 20;
const VALID_COLOR: [number, number, number] = [0.88, 0.72, 0.24];
const INVALID_COLOR: [number, number, number] = [0.82, 0.28, 0.22];
const HELPER_MAT = { doubleSided: true } as const;

export type DraftHelperHandle = {
  node: SceneNode;
  lastKey: string | null;
  resourceManager: ResourceManager;
};

export function spawnDraftHelper(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield
): DraftHelperHandle {
  const mesh = createDraftHelperMesh();
  const material = matteMaterial(resourceManager, 'DraftHelperValid', VALID_COLOR, VALID_COLOR, HELPER_MAT);
  const node = spawnMesh(scene, world, resourceManager, 'DraftHelper', mesh, material, {
    x: 0,
    y: sampleValleyHeight(field, 0, 0) + HELPER_LIFT,
    z: 0,
    scale: [0, 0, 0],
  });
  applyMeshVisibility(world, node, false, false);
  return { node, lastKey: 'hidden', resourceManager };
}

export function syncDraftHelper(
  world: World,
  field: ValleyHeightfield,
  handle: DraftHelperHandle,
  draft: (BuildDraft & { valid: boolean }) | null
): void {
  const key = helperKey(draft);
  if (handle.lastKey === key) return;
  handle.lastKey = key;
  if (!draft || key === 'hidden') {
    hideHelper(world, handle.node);
    return;
  }
  const radius = draftHelperRadius(draft.kind);
  applyPose(world, handle.node, {
    x: draft.x,
    y: draftHelperGroundY(field, draft.x, draft.z, radius),
    z: draft.z,
    yaw: draft.yaw,
    scale: [radius, 1, radius],
  });
  applyMeshVisibility(world, handle.node, true, false);
  paintDraftHelperTint(world, handle.resourceManager, handle, draft.valid);
}

export function paintDraftHelperTint(
  world: World,
  resourceManager: ResourceManager,
  handle: DraftHelperHandle,
  valid: boolean
): void {
  const renderable = world.getComponent(handle.node.entityId, RenderableComponent);
  if (!renderable) return;
  const name = valid ? 'DraftHelperValid' : 'DraftHelperInvalid';
  const color = valid ? VALID_COLOR : INVALID_COLOR;
  renderable.material = matteMaterial(resourceManager, name, color, color, HELPER_MAT);
}

/** Une terre n’a pas de sens : ses piquets suffisent. */
function helperKey(draft: (BuildDraft & { valid: boolean }) | null): string {
  if (!draft?.pinned || landRadius(draft.kind)) return 'hidden';
  return `${draft.kind}:${draft.x}:${draft.z}:${draft.yaw}:${draft.valid}`;
}

function hideHelper(world: World, node: SceneNode): void {
  const transform = world.getComponent(node.entityId, TransformComponent);
  if (transform) {
    transform.scale[0] = 0;
    transform.scale[1] = 0;
    transform.scale[2] = 0;
    transform.updateLocalTransform();
  }
  applyMeshVisibility(world, node, false, false);
}

export function draftHelperGroundY(
  field: ValleyHeightfield,
  x: number,
  z: number,
  radius: number
): number {
  const reach = radius * 1.3;
  let peak = sampleValleyHeight(field, x, z);
  for (let step = 0; step < 8; step += 1) {
    const angle = (step / 8) * Math.PI * 2;
    peak = Math.max(
      peak,
      sampleValleyHeight(field, x + Math.sin(angle) * reach, z + Math.cos(angle) * reach)
    );
  }
  return peak + HELPER_LIFT;
}

export function createDraftHelperMesh(): Mesh {
  const vertices: number[] = [];
  const indices: number[] = [];
  addRing(vertices, indices, 0.86, 1, 36);
  addTriangle(vertices, indices, [-0.08, 0.01, 0.72], [-0.08, 0.01, 1.1], [0.08, 0.01, 1.1]);
  addTriangle(vertices, indices, [-0.08, 0.01, 0.72], [0.08, 0.01, 1.1], [0.08, 0.01, 0.72]);
  addTriangle(vertices, indices, [-0.24, 0.02, 1.06], [0, 0.02, 1.5], [0.24, 0.02, 1.06]);
  addDisc(vertices, indices, 0, 1.08, 0.16, 14, 0.03);
  return new Mesh(new Float32Array(vertices), new Uint32Array(indices), 'draft-helper');
}

function addRing(vertices: number[], indices: number[], inner: number, outer: number, steps: number): void {
  const start = vertices.length / MESH_STRIDE;
  for (let step = 0; step <= steps; step += 1) {
    const angle = (step / steps) * Math.PI * 2;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    pushVertex(vertices, sin * inner, 0, cos * inner);
    pushVertex(vertices, sin * outer, 0, cos * outer);
  }
  for (let step = 0; step < steps; step += 1) {
    const i = start + step * 2;
    indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  }
}

function addDisc(
  vertices: number[],
  indices: number[],
  x: number,
  z: number,
  radius: number,
  steps: number,
  y = 0
): void {
  const start = vertices.length / MESH_STRIDE;
  pushVertex(vertices, x, y, z);
  for (let step = 0; step <= steps; step += 1) {
    const angle = (step / steps) * Math.PI * 2;
    pushVertex(vertices, x + Math.sin(angle) * radius, y, z + Math.cos(angle) * radius);
  }
  for (let step = 0; step < steps; step += 1) {
    indices.push(start, start + 1 + step, start + 2 + step);
  }
}

function addTriangle(
  vertices: number[],
  indices: number[],
  a: [number, number, number],
  b: [number, number, number],
  c: [number, number, number]
): void {
  const start = vertices.length / MESH_STRIDE;
  pushVertex(vertices, a[0], a[1], a[2]);
  pushVertex(vertices, b[0], b[1], b[2]);
  pushVertex(vertices, c[0], c[1], c[2]);
  indices.push(start, start + 1, start + 2);
}

function pushVertex(vertices: number[], x: number, y: number, z: number): void {
  vertices.push(x, y, z, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
}
