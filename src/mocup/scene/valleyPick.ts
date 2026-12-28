import { TransformComponent, type Engine, type World } from '@naanouff/w3dts-core';
import { mat4, vec4 } from 'gl-matrix';
import {
  activeConstructionSite,
  standingCount,
  standingHousing,
  structureById,
  type Colony,
} from '../../game/colony';
import { CAMP_POINTS } from '../../game/model/campPreset';
import { draftAnchorHeight, draftFootprintRadius } from '../../gameView/buildPlacement';
import { jobPostPoint } from '../../gameView/jobPosts';
import { resourceNodeDef } from '../../game/model/resourceNodes';
import { resourceNodeWorldPoint } from './resourceNodeScene';
import {
  selectableTargets,
  targetId,
  type SelectionTarget,
} from '../../gameView/selection';
import { sampleValleyHeight, type ValleyHeightfield } from '../blockout/valleyHeight';

export const CLICK_SLOP_PX = 6;
export const PICK_RADIUS_PX = 28;
export const HUT_PICK_PAD_PX = 8;

const HUT_PICK_HALF = 1.45;
const HUT_PICK_HEIGHT = 2.6;
const PLOT_PICK_HALF = 1.15;
const PLOT_PICK_HEIGHT = 0.3;

export type ScreenPoint = { x: number; y: number };

export type ScreenBox = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

export type ProjectedTarget = ScreenPoint & {
  id: string;
  radius?: number;
  box?: ScreenBox;
};

export type PickScene = {
  world: World;
  field: ValleyHeightfield;
  inhabitantEntities: readonly number[];
};

export function isClickGesture(dx: number, dy: number, slop = CLICK_SLOP_PX): boolean {
  return Math.hypot(dx, dy) <= slop;
}

export function pickNearestProjected(
  click: ScreenPoint,
  targets: readonly ProjectedTarget[],
  radius = PICK_RADIUS_PX
): string | null {
  let best: { id: string; distance: number } | null = null;
  for (const target of targets) {
    const distance = Math.hypot(target.x - click.x, target.y - click.y);
    const hit = target.box
      ? containsClick(target.box, click)
      : distance <= (target.radius ?? radius);
    if (!hit) continue;
    if (!best || distance < best.distance) best = { id: target.id, distance };
  }
  return best?.id ?? null;
}

export function projectWorldToScreen(
  viewProjection: mat4,
  point: readonly [number, number, number],
  width: number,
  height: number
): ScreenPoint | null {
  const clip = vec4.transformMat4(vec4.create(), vec4.fromValues(point[0], point[1], point[2], 1), viewProjection);
  if (clip[3] === 0) return null;
  const ndcX = clip[0] / clip[3];
  const ndcY = clip[1] / clip[3];
  const ndcZ = clip[2] / clip[3];
  if (ndcZ < -1 || ndcZ > 1) return null;
  return {
    x: ((ndcX + 1) / 2) * width,
    y: ((1 - ndcY) / 2) * height,
  };
}

export function cameraViewProjection(engine: Engine): mat4 | null {
  const camera = engine.getActiveCamera() ?? engine.getEditorCamera();
  if (!camera) return null;
  const viewProjection = mat4.create();
  mat4.multiply(viewProjection, camera.component.projectionMatrix, camera.component.viewMatrix);
  return viewProjection;
}

export function pickValleyTarget(
  engine: Engine,
  canvas: HTMLCanvasElement,
  scene: PickScene,
  colony: Colony,
  click: ScreenPoint
): SelectionTarget | null {
  const viewProjection = cameraViewProjection(engine);
  if (!viewProjection) return null;
  const width = canvas.clientWidth || canvas.width;
  const height = canvas.clientHeight || canvas.height;
  const projected = projectSelectableTargets(scene, colony, viewProjection, width, height);
  const id = pickNearestProjected(click, projected);
  if (!id) return null;
  return selectableTargets(colony).find((target) => targetId(target) === id) ?? null;
}

export function targetWorldPoint(
  scene: PickScene,
  colony: Colony,
  target: SelectionTarget
): [number, number, number] | null {
  if (target.kind === 'agent') {
    const index = colony.people.findIndex((person) => person.id === target.id);
    const entity = scene.inhabitantEntities[index];
    if (entity === undefined) return null;
    const transform = scene.world.getComponent(entity, TransformComponent);
    if (!transform) return null;
    return [transform.position[0], transform.position[1] + 1, transform.position[2]];
  }
  if (target.kind === 'hut') {
    const shelter = standingHousing(colony)[target.index]?.position ?? CAMP_POINTS.huts[target.index];
    if (!shelter) return null;
    return groundPoint(scene.field, shelter.x, shelter.z, 1.2);
  }
  if (target.kind === 'dryer' || (target.kind === 'site' && activeConstructionSite(colony)?.kind === 'dryer')) {
    const dryer = colony.structures.find((structure) => structure.kind === 'dryer');
    if (!dryer) return null;
    return groundPoint(scene.field, dryer.position.x, dryer.position.z, 0.8);
  }
  if (target.kind === 'warehouse' || (target.kind === 'site' && activeConstructionSite(colony)?.kind === 'warehouse')) {
    const warehouse = colony.structures.find((structure) => structure.kind === 'warehouse');
    if (!warehouse) return null;
    return groundPoint(scene.field, warehouse.position.x, warehouse.position.z, 1.1);
  }
  if (target.kind === 'site') {
    const site = colony.structures.find((structure) => structure.state === 'site');
    if (!site) return null;
    return groundPoint(scene.field, site.position.x, site.position.z, 1.2);
  }
  if (target.kind === 'fire') {
    const fire = structureById(colony, 'fire')?.position ?? CAMP_POINTS.fire;
    return groundPoint(scene.field, fire.x, fire.z, 0.6);
  }
  if (target.kind === 'node') {
    return resourceNodeWorldPoint(scene.field, colony, target.id);
  }
  if (target.kind === 'post') {
    const post = jobPostPoint(target.job);
    return groundPoint(scene.field, post.x, post.z, 0.2);
  }
  return null;
}

function projectSelectableTargets(
  scene: PickScene,
  colony: Colony,
  viewProjection: mat4,
  width: number,
  height: number
): ProjectedTarget[] {
  const projected: ProjectedTarget[] = [];
  for (const target of selectableTargets(colony)) {
    const world = targetWorldPoint(scene, colony, target);
    if (!world) continue;
    const screen = projectWorldToScreen(viewProjection, world, width, height);
    if (!screen) continue;
    const box = buildingScreenBox(scene, colony, target, viewProjection, width, height);
    projected.push(box ? { id: targetId(target), ...screen, box } : { id: targetId(target), ...screen });
  }
  return projected;
}

function buildingScreenBox(
  scene: PickScene,
  colony: Colony,
  target: SelectionTarget,
  viewProjection: mat4,
  width: number,
  height: number
): ScreenBox | undefined {
  const volume = buildingPickVolume(colony, target);
  if (!volume) return undefined;
  const groundY = sampleValleyHeight(scene.field, volume.x, volume.z);
  const corners: Array<[number, number, number]> = [];
  for (const x of [volume.x - volume.half, volume.x + volume.half]) {
    for (const z of [volume.z - volume.half, volume.z + volume.half]) {
      corners.push([x, groundY, z], [x, groundY + volume.height, z]);
    }
  }
  return screenBoxFromWorldPoints(corners, viewProjection, width, height, HUT_PICK_PAD_PX);
}

function buildingPickVolume(
  colony: Colony,
  target: SelectionTarget
): { x: number; z: number; half: number; height: number } | null {
  if (target.kind === 'hut') {
    const hut = standingHousing(colony)[target.index];
    if (!hut) return null;
    return { x: hut.position.x, z: hut.position.z, half: HUT_PICK_HALF, height: HUT_PICK_HEIGHT };
  }
  if (target.kind === 'site') {
    const site = colony.structures.find((structure) => structure.state === 'site');
    if (!site) return null;
    return {
      x: site.position.x,
      z: site.position.z,
      half: Math.max(HUT_PICK_HALF, draftFootprintRadius(site.kind)),
      height: draftAnchorHeight(site.kind),
    };
  }
  if (target.kind === 'dryer' && standingCount(colony, 'dryer') > 0) {
    const dryer = colony.structures.find((structure) => structure.kind === 'dryer' && structure.state === 'standing');
    if (!dryer) return null;
    return { x: dryer.position.x, z: dryer.position.z, half: 1.5, height: 1.8 };
  }
  if (target.kind === 'warehouse' && standingCount(colony, 'warehouse') > 0) {
    const warehouse = colony.structures.find((structure) => structure.kind === 'warehouse' && structure.state === 'standing');
    if (!warehouse) return null;
    return { x: warehouse.position.x, z: warehouse.position.z, half: 1.6, height: 2.4 };
  }
  if (target.kind === 'node') {
    const node = colony.resourceNodes.find((entry) => entry.id === target.id);
    if (!node) return null;
    const footprint = resourceNodeDef(node.kind).footprintRadius;
    const height = node.kind.includes('tree') ? 3.2 : node.kind.includes('stone') ? 1.1 : 0.9;
    return { x: node.position.x, z: node.position.z, half: Math.max(0.7, footprint), height };
  }
  return null;
}

export function isClickInsideDraftBody(
  engine: Engine,
  canvas: HTMLCanvasElement,
  field: ValleyHeightfield,
  draft: { kind: string; x: number; z: number },
  click: ScreenPoint
): boolean {
  const viewProjection = cameraViewProjection(engine);
  if (!viewProjection) return false;
  const width = canvas.clientWidth || canvas.width;
  const height = canvas.clientHeight || canvas.height;
  const half = draftFootprintRadius(draft.kind);
  const top = draftAnchorHeight(draft.kind);
  const groundY = sampleValleyHeight(field, draft.x, draft.z);
  const corners: Array<[number, number, number]> = [];
  for (const x of [draft.x - half, draft.x + half]) {
    for (const z of [draft.z - half, draft.z + half]) {
      corners.push([x, groundY, z], [x, groundY + top, z]);
    }
  }
  const box = screenBoxFromWorldPoints(corners, viewProjection, width, height, HUT_PICK_PAD_PX);
  return box ? containsClick(box, click) : false;
}

export function raycastHorizontalPlane(
  engine: Engine,
  canvas: HTMLCanvasElement,
  planeY: number,
  click: ScreenPoint
): { x: number; z: number } | null {
  const ray = cameraWorldRay(engine, canvas, click);
  if (!ray || Math.abs(ray.dir[1]) < 1e-5) return null;
  const dist = (planeY - ray.origin[1]) / ray.dir[1];
  if (dist <= 0) return null;
  return {
    x: ray.origin[0] + ray.dir[0] * dist,
    z: ray.origin[2] + ray.dir[2] * dist,
  };
}

export function raycastValleyTerrain(
  engine: Engine,
  canvas: HTMLCanvasElement,
  field: ValleyHeightfield,
  click: ScreenPoint
): { x: number; z: number } | null {
  const ray = cameraWorldRay(engine, canvas, click);
  if (!ray) return null;
  const { origin, dir } = ray;
  const [ux, uy, uz] = dir;

  let prevDist = 0;
  let best: { x: number; z: number; delta: number } | null = null;
  const maxDist = 180;
  const stepMeters = 1.5;
  for (let dist = 0; dist <= maxDist; dist += stepMeters) {
    const x = origin[0] + ux * dist;
    const y = origin[1] + uy * dist;
    const z = origin[2] + uz * dist;
    const delta = y - sampleValleyHeight(field, x, z);
    if (!best || Math.abs(delta) < Math.abs(best.delta)) best = { x, z, delta };
    if (delta <= 0) {
      return bisectTerrainRay(field, origin, dir, prevDist, dist);
    }
    prevDist = dist;
  }
  return best ? { x: best.x, z: best.z } : null;
}

function cameraWorldRay(
  engine: Engine,
  canvas: HTMLCanvasElement,
  click: ScreenPoint
): { origin: [number, number, number]; dir: [number, number, number] } | null {
  const viewProjection = cameraViewProjection(engine);
  if (!viewProjection) return null;
  const inverse = mat4.create();
  if (!mat4.invert(inverse, viewProjection)) return null;
  const width = canvas.clientWidth || canvas.width;
  const height = canvas.clientHeight || canvas.height;
  const ndcX = (click.x / width) * 2 - 1;
  const ndcY = 1 - (click.y / height) * 2;
  const origin = unproject(inverse, ndcX, ndcY, 0);
  const ahead = unproject(inverse, ndcX, ndcY, 0.95);
  if (!origin || !ahead) return null;
  const dx = ahead[0] - origin[0];
  const dy = ahead[1] - origin[1];
  const dz = ahead[2] - origin[2];
  const length = Math.hypot(dx, dy, dz);
  if (length === 0) return null;
  return { origin, dir: [dx / length, dy / length, dz / length] };
}

function bisectTerrainRay(
  field: ValleyHeightfield,
  origin: readonly [number, number, number],
  dir: readonly [number, number, number],
  lowDist: number,
  highDist: number
): { x: number; z: number } {
  let lo = lowDist;
  let hi = highDist;
  for (let i = 0; i < 12; i += 1) {
    const mid = (lo + hi) * 0.5;
    const x = origin[0] + dir[0] * mid;
    const y = origin[1] + dir[1] * mid;
    const z = origin[2] + dir[2] * mid;
    if (y - sampleValleyHeight(field, x, z) > 0) lo = mid;
    else hi = mid;
  }
  const hit = (lo + hi) * 0.5;
  return { x: origin[0] + dir[0] * hit, z: origin[2] + dir[2] * hit };
}

function unproject(inverse: mat4, x: number, y: number, z: number): [number, number, number] | null {
  const clip = vec4.transformMat4(vec4.create(), vec4.fromValues(x, y, z, 1), inverse);
  if (clip[3] === 0) return null;
  return [clip[0] / clip[3], clip[1] / clip[3], clip[2] / clip[3]];
}

function screenBoxFromWorldPoints(
  points: ReadonlyArray<readonly [number, number, number]>,
  viewProjection: mat4,
  width: number,
  height: number,
  pad = 0
): ScreenBox | undefined {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of points) {
    const screen = projectWorldToScreen(viewProjection, point, width, height);
    if (!screen) continue;
    minX = Math.min(minX, screen.x);
    minY = Math.min(minY, screen.y);
    maxX = Math.max(maxX, screen.x);
    maxY = Math.max(maxY, screen.y);
  }
  if (!Number.isFinite(minX)) return undefined;
  return {
    minX: minX - pad,
    minY: minY - pad,
    maxX: maxX + pad,
    maxY: maxY + pad,
  };
}

function containsClick(box: ScreenBox, click: ScreenPoint): boolean {
  return click.x >= box.minX && click.x <= box.maxX && click.y >= box.minY && click.y <= box.maxY;
}

function groundPoint(
  field: ValleyHeightfield,
  x: number,
  z: number,
  lift: number
): [number, number, number] {
  return [x, sampleValleyHeight(field, x, z) + lift, z];
}

export function canvasClickPoint(canvas: HTMLCanvasElement, event: PointerEvent): ScreenPoint {
  const bounds = canvas.getBoundingClientRect();
  return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
}
