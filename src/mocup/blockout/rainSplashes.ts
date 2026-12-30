import {
  InstancedMeshComponent,
  Material,
  PrimitiveFactory,
  SceneNode,
  type Mesh,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { RIVER } from '../layout';
import { createCampFireParticleMaterialOptions, particleLookGraph } from './campFire';
import { MEADOW_SCATTER_STRIDE, packMeadowScatterInstances, type PackedInstancePose } from './meadowScatter';
import { WATER_SURFACE_LIFT } from './riverIce';
import { sampleRiverHit, sampleRiverWaterHeight } from './valleyElevation';
import { VALLEY_WORLD_SIZE } from './valleyGraph';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

const GROUND_STEP = 0.85;
const GROUND_EDGE = VALLEY_WORLD_SIZE / 2 - 1;
const GROUND_ROW = Math.ceil((GROUND_EDGE * 2) / GROUND_STEP);
const VERTEX_STRIDE = 20;
/** Impacts par mètre carré d’emprise au sol d’un objet. */
const SURFACE_DENSITY = 4;
const MAX_PER_SURFACE = 60;
/** Une face plus raide que cela laisse filer la goutte sans l’éclabousser. */
const FLATTEST = 0.35;
export const MAX_RAIN_SPLASHES = 14000;

export type SurfacePose = { x: number; y: number; z: number; yaw: number; scale: number };

/** Un modèle posé dans la vallée, que la pluie frappe par-dessus. */
export type RainSurface = { mesh: Mesh; poses: readonly SurfacePose[]; shelters: boolean };

export type RainSplashHandle = {
  setAmount: (amount: number) => void;
  /** `signature` change quand un objet apparaît, disparaît ou bouge : les impacts sont alors reposés. */
  follow: (signature: () => string, surfaces: () => RainSurface[]) => void;
};

type Point = readonly [number, number, number];

export function spawnRainSplashes(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield
): RainSplashHandle {
  const mesh = PrimitiveFactory.createQuad();
  resourceManager.uploadMesh(mesh);
  const material = splashMaterial(resourceManager);
  const buffer = device.createBuffer({
    label: 'RainSplashes',
    size: MAX_RAIN_SPLASHES * MEADOW_SCATTER_STRIDE * 4,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
  });
  const node = new SceneNode('RainSplashes', world);
  scene.add(node);
  const instanced = new InstancedMeshComponent(
    mesh,
    material,
    buffer,
    0,
    Number.POSITIVE_INFINITY,
    0,
    undefined,
    undefined,
    false
  );
  instanced.castShadow = false;
  world.addComponent(node.entityId, instanced);

  let amount = 0;
  let placed: string | null = null;
  let count = 0;
  const ground = groundSplashes(field);
  return {
    setAmount(next) {
      if (next === amount) return;
      amount = next;
      instanced.instanceCount = amount > 0 ? count : 0;
      material.properties.set('amount', amount);
      resourceManager.updateMaterialUniforms(material);
    },
    follow(signature, surfaces) {
      if (amount <= 0) return;
      const next = signature();
      if (next === placed) return;
      placed = next;
      const packed = packMeadowScatterInstances(collectRainSplashes(field, surfaces(), ground));
      count = packed.length / MEADOW_SCATTER_STRIDE;
      instanced.instanceCount = count;
      device.queue.writeBuffer(buffer, 0, packed.buffer as ArrayBuffer, packed.byteOffset, packed.byteLength);
    },
  };
}

/** Où tombent les gouttes : le dessus des objets d’abord, puis le sol et l’eau qu’aucun toit n’abrite. */
export function collectRainSplashes(
  field: ValleyHeightfield,
  surfaces: readonly RainSurface[],
  ground: readonly PackedInstancePose[] = groundSplashes(field)
): PackedInstancePose[] {
  const splashes: PackedInstancePose[] = [];
  const dry = new Uint8Array(ground.length);
  for (const { mesh, poses, shelters } of surfaces) {
    const { tops, reach } = rainedShape(mesh);
    for (const [index, pose] of poses.entries()) {
      if (shelters) shelter(ground, dry, pose, reach * pose.scale * 0.8);
      const wanted = Math.ceil(Math.PI * (reach * pose.scale) ** 2 * SURFACE_DENSITY);
      for (let hit = 0; hit < Math.min(MAX_PER_SURFACE, wanted); hit += 1) {
        const top = tops[(index * 17 + hit) % Math.max(1, tops.length)];
        if (top) splashes.push(splashAt(...toWorld(top, pose)));
      }
    }
  }
  for (let index = 0; index < ground.length && splashes.length < MAX_RAIN_SPLASHES; index += 1) {
    if (!dry[index]) splashes.push(ground[index]!);
  }
  return splashes.slice(0, MAX_RAIN_SPLASHES);
}

/** Les impacts au sol et sur l’eau, une fois pour toutes : le terrain ne change pas. Rangés par lignes de `GROUND_ROW`. */
export function groundSplashes(field: ValleyHeightfield): PackedInstancePose[] {
  const splashes: PackedInstancePose[] = [];
  for (let row = 0; row < GROUND_ROW; row += 1) {
    for (let col = 0; col < GROUND_ROW; col += 1) {
      const gx = row * GROUND_STEP - GROUND_EDGE;
      const gz = col * GROUND_STEP - GROUND_EDGE;
      const x = gx + hash(gx, gz) * GROUND_STEP;
      const z = gz + hash(gz + 3.1, gx) * GROUND_STEP;
      splashes.push(splashAt(x, wetHeight(field, x, z), z));
    }
  }
  return splashes;
}

/** Seules les mailles sous le toit sont regardées. */
function shelter(ground: readonly PackedInstancePose[], dry: Uint8Array, roof: SurfacePose, radius: number): void {
  const cell = (at: number): number => Math.min(GROUND_ROW - 1, Math.max(0, Math.floor((at + GROUND_EDGE) / GROUND_STEP)));
  for (let row = cell(roof.x - radius); row <= cell(roof.x + radius); row += 1) {
    for (let col = cell(roof.z - radius); col <= cell(roof.z + radius); col += 1) {
      const index = row * GROUND_ROW + col;
      const spot = ground[index]!;
      if (Math.hypot(spot.x - roof.x, spot.z - roof.z) < radius) dry[index] = 1;
    }
  }
}

type RainedShape = { tops: Point[]; reach: number };
const rainedShapes = new WeakMap<Mesh, RainedShape>();

/** Le dessus d’un modèle ne se mesure qu’une fois, quel que soit le nombre de ses copies. */
function rainedShape(mesh: Mesh): RainedShape {
  let shape = rainedShapes.get(mesh);
  if (!shape) {
    shape = { tops: meshTops(mesh), reach: footprintRadius(mesh) };
    rainedShapes.set(mesh, shape);
  }
  return shape;
}

/** Des points du modèle tournés vers le ciel, tirés au sort selon l’aire vue d’en haut. */
export function meshTops(mesh: Pick<Mesh, 'vertices' | 'indices'>, count = 240): Point[] {
  const { vertices, indices } = mesh;
  const faces: Array<{ corners: [Point, Point, Point]; until: number }> = [];
  let area = 0;
  for (let index = 0; index + 2 < indices.length; index += 3) {
    const a = vertexAt(vertices, indices[index]!);
    const b = vertexAt(vertices, indices[index + 1]!);
    const c = vertexAt(vertices, indices[index + 2]!);
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
    const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const;
    const up = ab[2] * ac[0] - ab[0] * ac[2];
    const size = Math.hypot(ab[1] * ac[2] - ab[2] * ac[1], up, ab[0] * ac[1] - ab[1] * ac[0]);
    if (size <= 0 || up / size < FLATTEST) continue;
    area += up;
    faces.push({ corners: [a, b, c], until: area });
  }
  if (faces.length === 0) return [];
  return Array.from({ length: count }, (_, index) => {
    const aim = hash(index, 4.7) * area;
    const { corners } = faces[firstReaching(faces, aim)]!;
    const s = Math.sqrt(hash(index, 9.2));
    const t = hash(index, 13.9);
    const mixed = (axis: 0 | 1 | 2): number =>
      corners[0][axis] * (1 - s) + corners[1][axis] * s * (1 - t) + corners[2][axis] * s * t;
    return [mixed(0), mixed(1), mixed(2)] as const;
  });
}

function firstReaching(faces: ReadonlyArray<{ until: number }>, aim: number): number {
  let low = 0;
  let high = faces.length - 1;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (faces[middle]!.until < aim) low = middle + 1;
    else high = middle;
  }
  return low;
}

function vertexAt(vertices: Float32Array, index: number): Point {
  const offset = index * VERTEX_STRIDE;
  return [vertices[offset]!, vertices[offset + 1]!, vertices[offset + 2]!];
}

function footprintRadius({ vertices }: Mesh): number {
  let reach = 0;
  for (let offset = 0; offset < vertices.length; offset += VERTEX_STRIDE) {
    reach = Math.max(reach, Math.hypot(vertices[offset]!, vertices[offset + 2]!));
  }
  return reach;
}

function toWorld([x, y, z]: Point, pose: SurfacePose): [number, number, number] {
  const cos = Math.cos(pose.yaw) * pose.scale;
  const sin = Math.sin(pose.yaw) * pose.scale;
  return [pose.x + x * cos + z * sin, pose.y + y * pose.scale, pose.z - x * sin + z * cos];
}

function splashAt(x: number, y: number, z: number): PackedInstancePose {
  const scale = 0.16 + 0.1 * hash(x, z);
  return { x, y: y + scale * 0.42, z, yaw: 0, scale, color: [hash(z, x), hash(x + 1.7, z), 1] };
}

function wetHeight(field: ValleyHeightfield, x: number, z: number): number {
  const ground = sampleValleyHeight(field, x, z);
  if (sampleRiverHit(x, z).dist > RIVER.bankHalfWidth) return ground;
  return Math.max(ground, sampleRiverWaterHeight(x, z) + WATER_SURFACE_LIFT);
}

function splashMaterial(resourceManager: ResourceManager): Material {
  const options = createCampFireParticleMaterialOptions(particleLookGraph('weather_splash_look', 0));
  const material = new Material({
    ...options,
    name: 'RainSplash',
    properties: { ...options.properties, amount: 0 },
  });
  resourceManager.uploadMaterial(material);
  return material;
}

function hash(x: number, z: number): number {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return value - Math.floor(value);
}
