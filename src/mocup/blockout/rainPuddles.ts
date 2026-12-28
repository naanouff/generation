import {
  Mesh,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { RIVER, RIVER_SPLINE } from '../layout';
import type { WeatherPrecip } from '../weather';
import { valleyPuddleMaterial } from './materials';
import { spawnMesh } from './spawn';
import { sampleRiverHit } from './valleyElevation';
import { valleyGroundHoldsPuddle } from './valleyGroundLook';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export const RAIN_PUDDLE_COUNT = 14;
export const RAIN_PUDDLE_LIFT = 0.028;

const MIN_GAP = 0.25;
const BIG_PUDDLE_REACH = 6.5;
const FILL_SECONDS = 25;
const DRY_SECONDS = 40;
const STRIDE = 20;

export type RainPuddleSite = {
  x: number;
  z: number;
  yaw: number;
  radius: number;
  seed: number;
};

export type RainPuddleHandle = {
  setWeather: (precip: WeatherPrecip) => void;
  update: (deltaTime: number) => void;
};

export function rainPuddlesVisible(precip: WeatherPrecip): boolean {
  return precip === 'rain';
}

export function collectRainPuddleSites(): RainPuddleSite[] {
  const ranked = puddleCandidates()
    .filter((site) => valleyGroundHoldsPuddle(site.x, site.z))
    .sort((a, b) => hash(a.x, a.z) - hash(b.x, b.z));

  const picked: RainPuddleSite[] = [];
  for (const site of ranked) {
    if (picked.some((other) => Math.hypot(site.x - other.x, site.z - other.z) < (site.radius + other.radius) * 0.8 + MIN_GAP)) {
      continue;
    }
    picked.push({
      ...site,
      seed: uniqueSeed(site.seed, picked.length),
    });
    if (picked.length >= RAIN_PUDDLE_COUNT) break;
  }
  return picked;
}

export function spawnRainPuddles(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield
): RainPuddleHandle {
  const material = valleyPuddleMaterial(resourceManager);
  const poses: Array<{ entity: number; radius: number }> = [];

  for (const [index, site] of collectRainPuddleSites().entries()) {
    const mesh = createPuddleQuadMesh(site.seed);
    const ground = sampleValleyHeight(field, site.x, site.z);
    const node = spawnMesh(scene, world, resourceManager, `RainPuddle${index}`, mesh, material, {
      x: site.x,
      y: ground + RAIN_PUDDLE_LIFT,
      z: site.z,
      yaw: site.yaw,
      scale: [0, 0, 0],
    });
    poses.push({ entity: node.entityId, radius: site.radius });
  }

  let precip: WeatherPrecip = 'none';
  let level = 0;
  return {
    setWeather(next: WeatherPrecip) {
      precip = next;
    },
    update(deltaTime: number) {
      const next = puddleLevel(level, precip, deltaTime);
      if (next === level) return;
      level = next;
      const spread = Math.sqrt(level);
      for (const pose of poses) {
        const transform = world.getComponent(pose.entity, TransformComponent);
        if (!transform) continue;
        const size = pose.radius * 2 * spread;
        transform.scale[0] = size;
        transform.scale[1] = level > 0 ? 1 : 0;
        transform.scale[2] = size;
        transform.updateLocalTransform();
      }
    },
  };
}

export function createPuddleQuadMesh(seed: number): Mesh {
  const vertices = new Float32Array(4 * STRIDE);
  writePuddleVertex(vertices, 0, -0.5, 0, -0.5, 0, 0, seed);
  writePuddleVertex(vertices, 1, 0.5, 0, -0.5, 1, 0, seed);
  writePuddleVertex(vertices, 2, 0.5, 0, 0.5, 1, 1, seed);
  writePuddleVertex(vertices, 3, -0.5, 0, 0.5, 0, 1, seed);
  return new Mesh(vertices, new Uint32Array([0, 1, 2, 0, 2, 3]), 'valley-puddle');
}

function puddleCandidates(): RainPuddleSite[] {
  const sites: RainPuddleSite[] = [];

  for (let z = -7.2; z <= 7.2; z += 0.48) {
    for (let x = -7.2; x <= 7.2; x += 0.48) {
      sites.push(makeSite(x, z));
    }
  }

  for (let i = 0; i < RIVER_SPLINE.length - 1; i += 1) {
    const a = RIVER_SPLINE[i];
    const b = RIVER_SPLINE[i + 1];
    if (!a || !b) continue;
    for (let t = 0.15; t <= 0.85; t += 0.2) {
      const x = a.x + (b.x - a.x) * t;
      const z = a.z + (b.z - a.z) * t;
      const hit = sampleRiverHit(x, z);
      const dx = x - hit.x;
      const dz = z - hit.z;
      const len = Math.hypot(dx, dz) || 1;
      const bank = RIVER.waterHalfWidth + 0.95;
      sites.push(makeSite(hit.x + (dx / len) * bank, hit.z + (dz / len) * bank));
      sites.push(makeSite(hit.x - (dx / len) * bank, hit.z - (dz / len) * bank));
    }
  }

  return sites;
}

function makeSite(x: number, z: number): RainPuddleSite {
  const jitterX = (hash(x, z) - 0.5) * 0.16;
  const jitterZ = (hash(x + 4.2, z - 2.7) - 0.5) * 0.16;
  return {
    x: x + jitterX,
    z: z + jitterZ,
    yaw: hash(x - 1.3, z + 5.1) * Math.PI,
    radius: puddleRadius(x, z),
    seed: hash(x + 11.2, z - 6.8),
  };
}

/** Beaucoup de petites flaques, quelques grandes, celles-ci sur le sol plat du camp. */
function puddleRadius(x: number, z: number): number {
  const spread = Math.hypot(x, z) < BIG_PUDDLE_REACH ? 1.1 : 0.35;
  return 0.65 + hash(x + 8.4, z - 3.6) ** 2 * spread;
}

/** Part de la flaque remplie, de 0 à 1 : la pluie la remplit, elle sèche ensuite, la neige la recouvre. */
export function puddleLevel(level: number, precip: WeatherPrecip, deltaTime: number): number {
  if (precip === 'snow') return 0;
  const step = rainPuddlesVisible(precip) ? deltaTime / FILL_SECONDS : -deltaTime / DRY_SECONDS;
  return Math.min(1, Math.max(0, level + step));
}

function uniqueSeed(seed: number, index: number): number {
  return hash(seed + index * 0.173, seed * 3.1 - index);
}

function writePuddleVertex(
  vertices: Float32Array,
  cursor: number,
  x: number,
  y: number,
  z: number,
  u: number,
  v: number,
  seed: number
): void {
  const o = cursor * STRIDE;
  vertices[o] = x;
  vertices[o + 1] = y;
  vertices[o + 2] = z;
  vertices[o + 3] = u;
  vertices[o + 4] = v;
  vertices[o + 7] = 0;
  vertices[o + 8] = 1;
  vertices[o + 9] = 0;
  vertices[o + 10] = 1;
  vertices[o + 11] = 0;
  vertices[o + 12] = 0;
  vertices[o + 13] = 0;
  vertices[o + 14] = 0;
  vertices[o + 15] = 1;
  vertices[o + 16] = seed;
  vertices[o + 17] = 1;
  vertices[o + 18] = 1;
  vertices[o + 19] = 1;
}

function hash(x: number, z: number): number {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return value - Math.floor(value);
}
