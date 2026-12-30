import {
  Mesh,
  RenderableComponent,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { RIVER, RIVER_SPLINE } from '../layout';
import type { WeatherPrecip } from '../weather';
import { sampleGroundWear } from './groundWear';
import { applyMeshVisibility } from './meshVisibility';
import { setValleyPuddleWaterline, valleyPuddleMaterial } from './materials';
import { spawnMesh } from './spawn';
import { sampleRiverHit, sampleValleyElevation } from './valleyElevation';
import { valleyGroundHoldsPuddle } from './valleyGroundLook';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export const RAIN_PUDDLE_COUNT = 14;
const BANK_PUDDLES = 4;
export const RAIN_PUDDLE_LIFT = 0.028;

const MIN_GAP = 0.25;
const BIG_PUDDLE_REACH = 6.5;
/** Autour du camp, là où les allées et venues mettent la terre à nu. */
const PATH_REACH = 20;
/** Un jour de pluie dure une minute à vitesse normale : les flaques se rejoignent vers la fin. */
const FILL_SECONDS = 50;
const DRY_SECONDS = 60;
/** Chaque maille du terrain est coupée en autant de mailles de flaque. */
const CELL_SPLIT = 3;
/** Mailles découpées à chaque image. */
const CELLS_PER_FRAME = 120;
const DRY_WATERLINE = 1.35;
const FULL_WATERLINE = 0.27;
/** En dessous, ni eau ni boue, même au plus haut. */
const DRIEST_HOLD = 0.08;
const STEEPEST_SITE = 0.3;
/** Un point et ceux qui l’entourent, à deux mailles de flaque. */
const SURROUNDINGS = [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const;

export type RainPuddleSite = {
  x: number;
  z: number;
  yaw: number;
  radius: number;
};

export type RainPuddleHandle = {
  setWeather: (precip: WeatherPrecip) => void;
  update: (seconds: number) => void;
  /** Assèche tout d’un coup, pour une nouvelle partie. */
  dry: () => void;
};

export function rainPuddlesVisible(precip: WeatherPrecip): boolean {
  return precip === 'rain';
}

export function collectRainPuddleSites(): RainPuddleSite[] {
  const banks = ranked(bankCandidates());
  const paths = ranked(pathCandidates());
  const picked: RainPuddleSite[] = [];
  pickSites(picked, banks, BANK_PUDDLES);
  pickSites(picked, paths, RAIN_PUDDLE_COUNT);
  pickSites(picked, banks, RAIN_PUDDLE_COUNT);
  return picked;
}

function ranked(sites: RainPuddleSite[]): RainPuddleSite[] {
  return sites
    .filter((site) => valleyGroundHoldsPuddle(site.x, site.z) && unevenness(site) < STEEPEST_SITE)
    .sort((a, b) => hash(a.x, a.z) - hash(b.x, b.z));
}

function pickSites(picked: RainPuddleSite[], sites: readonly RainPuddleSite[], limit: number): void {
  const free = (site: RainPuddleSite): boolean =>
    picked.every((other) => Math.hypot(site.x - other.x, site.z - other.z) >= (site.radius + other.radius) * 0.8 + MIN_GAP);
  for (const site of sites) {
    if (picked.length >= limit) break;
    if (!free(site)) continue;
    picked.push(site);
    // Les flaques naissent par paires : une longue pluie réunit les deux.
    const twin = nearest(site, sites.filter(free));
    if (twin && picked.length < limit) picked.push(twin);
  }
}

export function spawnRainPuddles(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield
): RainPuddleHandle {
  const node = spawnMesh(
    scene,
    world,
    resourceManager,
    'RainPuddles',
    createPuddleSheet(field),
    valleyPuddleMaterial(resourceManager),
    { x: 0, y: 0, z: 0 }
  );
  applyMeshVisibility(world, node, false);

  /** La nappe en cours de découpe. L’eau ne se montre qu’après quelques secondes de pluie : elle a le temps. */
  let laying: Generator<void, Mesh> | null = null;
  const layPuddles = (sheet: Mesh): void => {
    const renderable = world.getComponent(node.entityId, RenderableComponent);
    if (!renderable) return;
    const dried = renderable.mesh;
    resourceManager.uploadMesh(sheet);
    renderable.mesh = sheet;
    resourceManager.releaseMeshGpuBuffers(dried);
  };

  let precip: WeatherPrecip = 'none';
  let level = 0;
  const fillTo = (next: number): void => {
    if (next === level) return;
    // Les flaques suivent les chemins du moment : la nappe est refaite quand la pluie commence.
    if (level === 0) laying = layPuddleSheet(field);
    if (next === 0) {
      laying = null;
      applyMeshVisibility(world, node, false);
    }
    level = next;
    setValleyPuddleWaterline(resourceManager, puddleWaterline(level));
  };
  return {
    setWeather(next: WeatherPrecip) {
      precip = next;
    },
    update(seconds: number) {
      fillTo(puddleLevel(level, precip, seconds));
      const step = laying?.next();
      if (!step?.done) return;
      laying = null;
      layPuddles(step.value);
      applyMeshVisibility(world, node, true, false);
    },
    dry() {
      fillTo(0);
    },
  };
}

/**
 * Une seule nappe pour toutes les flaques, découpée dans les mailles du terrain : elle en épouse chaque pente.
 * Chaque point porte sa retenue d’eau, de 0 à 1. L’eau se montre là où la retenue dépasse la ligne d’eau :
 * quand la ligne descend, les flaques s’étendent, et deux voisines finissent par se rejoindre.
 */
export function createPuddleSheet(field: ValleyHeightfield): Mesh {
  const laying = layPuddleSheet(field);
  for (;;) {
    const step = laying.next();
    if (step.done) return step.value;
  }
}

/** La même nappe, découpée par petites tranches : une par image, sans à-coup au début de l’averse. */
export function* layPuddleSheet(field: ValleyHeightfield): Generator<void, Mesh> {
  const sites = collectRainPuddleSites();
  const step = field.worldSize / (field.resolution - 1) / CELL_SPLIT;
  const vertices: number[] = [];
  const indices: number[] = [];
  const holds = new Map<string, number>();
  const known = new Map<string, number>();

  const bare = new Map<string, boolean>();
  const isBare = (col: number, row: number): boolean => {
    const key = `${col},${row}`;
    let known = bare.get(key);
    if (known === undefined) {
      known = valleyGroundHoldsPuddle(field.originX + col * step, field.originZ + row * step);
      bare.set(key, known);
    }
    return known;
  };
  const holdAt = (col: number, row: number): number => {
    const key = `${col},${row}`;
    let hold = holds.get(key);
    if (hold === undefined) {
      hold = puddleHold(field, sites, field.originX + col * step, field.originZ + row * step);
      if (hold > 0) hold *= bareShare(col, row);
      holds.set(key, hold);
    }
    return hold;
  };
  /** Part de terre nue autour du point : l’eau s’arrête en douceur au bord de l’herbe et des ouvrages. */
  const bareShare = (col: number, row: number): number =>
    SURROUNDINGS.filter(([right, down]) => isBare(col + right, row + down)).length / SURROUNDINGS.length;
  const vertexAt = (col: number, row: number): number => {
    const key = `${col},${row}`;
    const existing = known.get(key);
    if (existing !== undefined) return existing;
    const x = field.originX + col * step;
    const z = field.originZ + row * step;
    const y = terrainFaceHeight(field, x, z) + RAIN_PUDDLE_LIFT;
    vertices.push(x, y, z, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, holdAt(col, row), 1, 1, 1);
    const index = known.size;
    known.set(key, index);
    return index;
  };

  for (const [index, [col, row]] of cellsAround(sites, field, step).entries()) {
    if (index % CELLS_PER_FRAME === CELLS_PER_FRAME - 1) yield;
    const wettest = Math.max(holdAt(col, row), holdAt(col + 1, row), holdAt(col, row + 1), holdAt(col + 1, row + 1));
    if (wettest < DRIEST_HOLD) continue;
    const i00 = vertexAt(col, row);
    const i10 = vertexAt(col + 1, row);
    const i01 = vertexAt(col, row + 1);
    const i11 = vertexAt(col + 1, row + 1);
    indices.push(i00, i01, i10, i10, i01, i11);
  }
  return new Mesh(new Float32Array(vertices), new Uint32Array(indices), 'valley-puddles');
}

/** Au-dessus de toute retenue quand le sol est sec, assez bas pour réunir les voisines après une longue pluie. */
export function puddleWaterline(level: number): number {
  return DRY_WATERLINE + (FULL_WATERLINE - DRY_WATERLINE) * level;
}

function puddleHold(field: ValleyHeightfield, sites: readonly RainPuddleSite[], x: number, z: number): number {
  let dry = 1;
  for (const site of sites) {
    const reach = Math.hypot(x - site.x, z - site.z) / site.radius;
    if (reach > 2) continue;
    const dx = x - site.x;
    const dz = z - site.z;
    const along = (dx * Math.cos(site.yaw) + dz * Math.sin(site.yaw)) / site.radius;
    const across = (dz * Math.cos(site.yaw) - dx * Math.sin(site.yaw)) / site.radius / 0.8;
    const climb = Math.abs(sampleValleyHeight(field, x, z) - sampleValleyHeight(field, site.x, site.z));
    dry *= 1 - Math.exp(-1.2 * (along * along + across * across) - climb * 5);
  }
  return 1 - dry < DRIEST_HOLD ? 0 : 1 - dry;
}

/** Hauteur du triangle affiché, là où l’interpolation du terrain s’en écarte au milieu des mailles. */
function terrainFaceHeight(field: ValleyHeightfield, x: number, z: number): number {
  const step = field.worldSize / (field.resolution - 1);
  const gx = (x - field.originX) / step;
  const gz = (z - field.originZ) / step;
  const x0 = field.originX + Math.floor(gx + 1e-6) * step;
  const z0 = field.originZ + Math.floor(gz + 1e-6) * step;
  const tx = Math.max(0, (x - x0) / step);
  const tz = Math.max(0, (z - z0) / step);
  const h10 = sampleValleyHeight(field, x0 + step, z0);
  const h01 = sampleValleyHeight(field, x0, z0 + step);
  if (tx + tz <= 1) {
    const h00 = sampleValleyHeight(field, x0, z0);
    return h00 + (h10 - h00) * tx + (h01 - h00) * tz;
  }
  const h11 = sampleValleyHeight(field, x0 + step, z0 + step);
  return h11 + (h01 - h11) * (1 - tx) + (h10 - h11) * (1 - tz);
}

function cellsAround(sites: readonly RainPuddleSite[], field: ValleyHeightfield, step: number): Array<[number, number]> {
  const cells = new Map<string, [number, number]>();
  for (const site of sites) {
    const reach = Math.ceil((site.radius * 2) / step);
    const col0 = Math.floor((site.x - field.originX) / step);
    const row0 = Math.floor((site.z - field.originZ) / step);
    for (let row = row0 - reach; row <= row0 + reach; row += 1) {
      for (let col = col0 - reach; col <= col0 + reach; col += 1) cells.set(`${col},${row}`, [col, row]);
    }
  }
  return [...cells.values()];
}

function pathCandidates(): RainPuddleSite[] {
  const sites: RainPuddleSite[] = [];

  for (let z = -PATH_REACH; z <= PATH_REACH; z += 0.48) {
    for (let x = -PATH_REACH; x <= PATH_REACH; x += 0.48) {
      if (sampleGroundWear(x, z) > 0) sites.push(makeSite(x, z));
    }
  }
  return sites;
}

function bankCandidates(): RainPuddleSite[] {
  const sites: RainPuddleSite[] = [];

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

function nearest(to: RainPuddleSite, sites: readonly RainPuddleSite[]): RainPuddleSite | null {
  let best: RainPuddleSite | null = null;
  let closest = Number.POSITIVE_INFINITY;
  for (const site of sites) {
    const distance = Math.hypot(site.x - to.x, site.z - to.z);
    if (distance >= closest) continue;
    best = site;
    closest = distance;
  }
  return best;
}

/** Le plus grand écart de hauteur entre le centre et le bord : l’eau ne tient pas sur une pente. */
function unevenness({ x, z, radius }: RainPuddleSite): number {
  const center = sampleValleyElevation(x, z);
  let worst = 0;
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * Math.PI * 2;
    const edge = sampleValleyElevation(x + Math.cos(angle) * radius * 0.7, z + Math.sin(angle) * radius * 0.7);
    worst = Math.max(worst, Math.abs(edge - center));
  }
  return worst;
}

function makeSite(x: number, z: number): RainPuddleSite {
  const jitterX = (hash(x, z) - 0.5) * 0.16;
  const jitterZ = (hash(x + 4.2, z - 2.7) - 0.5) * 0.16;
  return {
    x: x + jitterX,
    z: z + jitterZ,
    yaw: hash(x - 1.3, z + 5.1) * Math.PI,
    radius: puddleRadius(x, z),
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

function hash(x: number, z: number): number {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return value - Math.floor(value);
}
