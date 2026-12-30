import { VALLEY_ORIGIN } from './valleyGraph';

export const GROUND_WEAR_DISK = 30;
const GRASS_CHUNK_SIZE = 10;
export const GROUND_WEAR_ORIGIN = -GROUND_WEAR_DISK;
export const GROUND_WEAR_CELL = 0.5;
export const GROUND_WEAR_TEXTURE_SIZE = Math.round((GROUND_WEAR_DISK * 2) / GROUND_WEAR_CELL) + 1;
export const GROUND_WEAR_RADIUS = 0.7;
export const GROUND_WEAR_GRASS_THRESHOLD = 0.12;
export const GROUND_WEAR_GRASS_RETURN = 0.06;
export const GROUND_WEAR_UPLOAD_INTERVAL = 0.25;
export const GROUND_WEAR_CHUNKS_PER_FRAME = 2;

/** Une trace légère s’efface en un à deux jours ; un chemin bien marqué tient environ trois semaines. */
const DECAY_PER_SECOND = 1 / 600;
const PACKED_EARTH_HOLD = 0.85;
const STAMP_STEP = GROUND_WEAR_CELL * 0.5;

/** Ce qu’un passage laisse au sol. `ceiling` borne l’usure que ces pas peuvent creuser. */
export type GroundTrail = { radius: number; perMeter: number; ceiling: number };

export const HUMAN_TRAIL: GroundTrail = { radius: GROUND_WEAR_RADIUS, perMeter: 0.11, ceiling: 1 };

export type GroundWearClock = {
  deltaTime: number;
  paused: boolean;
  pace: number;
};

const cells = new Float32Array(GROUND_WEAR_TEXTURE_SIZE * GROUND_WEAR_TEXTURE_SIZE);
let dirty = false;
let active = false;
const dirtyChunks = new Set<string>();
const grassBlocked = new Uint8Array(cells.length);
export type GrassFreeSpot = { x: number; z: number; radius: number };

let grassFreeSpots: readonly GrassFreeSpot[] = [];
let bareSoil: readonly GrassFreeSpot[] = [];
let uploadAge = GROUND_WEAR_UPLOAD_INTERVAL;

export function resetGroundWear(): void {
  cells.fill(0);
  grassBlocked.fill(0);
  grassFreeSpots = [];
  bareSoil = [];
  dirtyChunks.clear();
  dirty = false;
  active = false;
  uploadAge = GROUND_WEAR_UPLOAD_INTERVAL;
}

/** Efface tous les chemins d’un coup ; l’herbe des parcelles usées est replantée. */
export function clearGroundWear(): void {
  if (!active) return;
  for (let index = 0; index < cells.length; index += 1) {
    if (cells[index] === 0) continue;
    cells[index] = 0;
    markDirtyCell(index);
  }
  dirty = true;
  active = false;
}

/** L’usure de tout le sol en texte court, un octet par case, pour la sauvegarde. */
export function groundWearText(): string {
  return btoa(Array.from(cells, (wear) => String.fromCharCode(Math.round(wear * 255))).join(''));
}

/** Remet les chemins d’une partie enregistrée. Un texte illisible laisse le sol neuf. */
export function restoreGroundWear(text: string): void {
  let bytes: string;
  try {
    bytes = atob(text);
  } catch {
    return;
  }
  if (bytes.length !== cells.length) return;
  for (let index = 0; index < cells.length; index += 1) {
    cells[index] = bytes.charCodeAt(index) / 255;
    if (cells[index]! > 0) active = true;
    markDirtyCell(index);
  }
  dirty = true;
}

export function sampleGroundWear(x: number, z: number): number {
  if (!active) return 0;
  if (Math.hypot(x, z) > GROUND_WEAR_DISK) return 0;
  const gx = (x - GROUND_WEAR_ORIGIN) / GROUND_WEAR_CELL;
  const gz = (z - GROUND_WEAR_ORIGIN) / GROUND_WEAR_CELL;
  const x0 = Math.floor(gx);
  const z0 = Math.floor(gz);
  const x1 = x0 + 1;
  const z1 = z0 + 1;
  const tx = gx - x0;
  const tz = gz - z0;
  const a = cellAt(x0, z0);
  const b = cellAt(x1, z0);
  const c = cellAt(x0, z1);
  const d = cellAt(x1, z1);
  return mix(mix(a, b, tx), mix(c, d, tx), tz);
}

export function stampGroundWearSegment(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
  clock: GroundWearClock,
  trail: GroundTrail = HUMAN_TRAIL
): void {
  if (clock.paused) return;
  const dist = Math.hypot(toX - fromX, toZ - fromZ);
  if (dist < 1e-5) return;
  const steps = Math.max(1, Math.ceil(dist / STAMP_STEP));
  const amount = (trail.perMeter * dist) / steps;
  for (let step = 0; step <= steps; step += 1) {
    const t = step / steps;
    stampDisk(fromX + (toX - fromX) * t, fromZ + (toZ - fromZ) * t, amount, trail);
  }
}

export function stepGroundWear(clock: GroundWearClock): boolean {
  if (clock.paused || !active) return dirty;
  const decay = DECAY_PER_SECOND * Math.max(0, clock.deltaTime) * Math.max(1, clock.pace);
  if (decay <= 0) return dirty;
  let changed = false;
  for (let index = 0; index < cells.length; index += 1) {
    const wear = cells[index] ?? 0;
    if (wear <= 0) continue;
    const next = Math.max(0, wear - decay * (1 - PACKED_EARTH_HOLD * wear));
    if (next === wear) continue;
    cells[index] = next;
    changed = true;
    markDirtyCell(index);
  }
  if (changed) dirty = true;
  if (changed && cells.every((wear) => wear <= 0)) active = false;
  return dirty;
}

export function packGroundWearTexture(): Uint8Array {
  const packed = new Uint8Array(cells.length * 4);
  for (let index = 0; index < cells.length; index += 1) {
    const value = Math.round(Math.max(0, Math.min(1, cells[index] ?? 0), soilShareAt(index)) * 255);
    const offset = index * 4;
    packed[offset] = value;
    packed[offset + 1] = value;
    packed[offset + 2] = value;
    packed[offset + 3] = 255;
  }
  dirty = false;
  return packed;
}

export function groundWearDirty(): boolean {
  return dirty;
}

export function consumeGroundWearUpload(deltaTime: number): boolean {
  uploadAge += Math.max(0, deltaTime);
  if (!dirty || uploadAge < GROUND_WEAR_UPLOAD_INTERVAL) return false;
  uploadAge = 0;
  return true;
}

/** Ronds où rien ne pousse : le sol sous un ouvrage ou une réserve. Seules les parcelles touchées sont replantées. */
export function setGrassFreeSpots(spots: readonly GrassFreeSpot[]): void {
  const same = (a: GrassFreeSpot, b: GrassFreeSpot): boolean => a.x === b.x && a.z === b.z && a.radius === b.radius;
  const changed = [
    ...spots.filter((spot) => !grassFreeSpots.some((known) => same(spot, known))),
    ...grassFreeSpots.filter((known) => !spots.some((spot) => same(spot, known))),
  ];
  for (const { x, z, radius } of changed) {
    for (const dx of [-radius, radius]) for (const dz of [-radius, radius]) dirtyChunks.add(grassChunkKey(x + dx, z + dz));
  }
  if (changed.length > 0) grassFreeSpots = [...spots];
}

/** La terre retournée : elle se peint comme un chemin, sans s’effacer ni compter comme de l’usure. */
export function setBareSoil(spots: readonly GrassFreeSpot[]): void {
  if (JSON.stringify(spots) === JSON.stringify(bareSoil)) return;
  bareSoil = [...spots];
  dirty = true;
}

/** Le bord n’est pas un cercle parfait : une bêche ne suit pas un compas. */
function soilShareAt(index: number): number {
  if (bareSoil.length === 0) return 0;
  const x = GROUND_WEAR_ORIGIN + (index % GROUND_WEAR_TEXTURE_SIZE) * GROUND_WEAR_CELL;
  const z = GROUND_WEAR_ORIGIN + Math.floor(index / GROUND_WEAR_TEXTURE_SIZE) * GROUND_WEAR_CELL;
  return bareSoil.reduce((share, spot) => {
    const angle = Math.atan2(x - spot.x, z - spot.z);
    const edge = spot.radius - 0.12 - 0.12 * Math.sin(angle * 5 + spot.x) - 0.08 * Math.sin(angle * 9 + spot.z);
    return Math.max(share, Math.min(1, Math.max(0, (edge - Math.hypot(x - spot.x, z - spot.z)) / GROUND_WEAR_CELL + 0.5)));
  }, 0);
}

export function onGrassFreeSpot(x: number, z: number, margin = 0): boolean {
  return grassFreeSpots.some((spot) => Math.hypot(x - spot.x, z - spot.z) < spot.radius + margin);
}

export function groundWearBlocksGrass(x: number, z: number): boolean {
  if (onGrassFreeSpot(x, z)) return true;
  if (!active) return false;
  if (Math.hypot(x, z) > GROUND_WEAR_DISK) return false;
  const ix = Math.round((x - GROUND_WEAR_ORIGIN) / GROUND_WEAR_CELL);
  const iz = Math.round((z - GROUND_WEAR_ORIGIN) / GROUND_WEAR_CELL);
  if (ix < 0 || iz < 0 || ix >= GROUND_WEAR_TEXTURE_SIZE || iz >= GROUND_WEAR_TEXTURE_SIZE) return false;
  return (grassBlocked[iz * GROUND_WEAR_TEXTURE_SIZE + ix] ?? 0) === 1;
}

export function takeDirtyGrassChunks(
  limit = Number.POSITIVE_INFINITY
): Array<{ ix: number; iz: number }> {
  const chunks: Array<{ ix: number; iz: number }> = [];
  for (const key of dirtyChunks) {
    if (chunks.length >= limit) break;
    dirtyChunks.delete(key);
    const [ixText, izText] = key.split(':');
    chunks.push({ ix: Number(ixText), iz: Number(izText) });
  }
  return chunks;
}

function stampDisk(x: number, z: number, amount: number, { radius, ceiling }: GroundTrail): void {
  const minX = Math.max(0, Math.floor((x - radius - GROUND_WEAR_ORIGIN) / GROUND_WEAR_CELL));
  const maxX = Math.min(
    GROUND_WEAR_TEXTURE_SIZE - 1,
    Math.ceil((x + radius - GROUND_WEAR_ORIGIN) / GROUND_WEAR_CELL)
  );
  const minZ = Math.max(0, Math.floor((z - radius - GROUND_WEAR_ORIGIN) / GROUND_WEAR_CELL));
  const maxZ = Math.min(
    GROUND_WEAR_TEXTURE_SIZE - 1,
    Math.ceil((z + radius - GROUND_WEAR_ORIGIN) / GROUND_WEAR_CELL)
  );

  for (let iz = minZ; iz <= maxZ; iz += 1) {
    for (let ix = minX; ix <= maxX; ix += 1) {
      const px = GROUND_WEAR_ORIGIN + ix * GROUND_WEAR_CELL;
      const pz = GROUND_WEAR_ORIGIN + iz * GROUND_WEAR_CELL;
      if (Math.hypot(px, pz) > GROUND_WEAR_DISK) continue;
      const dist = Math.hypot(px - x, pz - z);
      if (dist >= radius) continue;
      const falloff = 1 - dist / radius;
      const index = iz * GROUND_WEAR_TEXTURE_SIZE + ix;
      const worn = cells[index] ?? 0;
      const next = Math.min(ceiling, worn + amount * falloff);
      if (next <= worn) continue;
      cells[index] = next;
      dirty = true;
      active = true;
      markDirtyCell(index);
    }
  }
}

function markDirtyCell(index: number): void {
  const wear = cells[index] ?? 0;
  const wasBlocked = (grassBlocked[index] ?? 0) === 1;
  const blocked = wasBlocked
    ? wear > GROUND_WEAR_GRASS_RETURN
      ? 1
      : 0
    : wear > GROUND_WEAR_GRASS_THRESHOLD
      ? 1
      : 0;
  if (blocked === grassBlocked[index]) return;
  grassBlocked[index] = blocked;
  const ix = index % GROUND_WEAR_TEXTURE_SIZE;
  const iz = Math.floor(index / GROUND_WEAR_TEXTURE_SIZE);
  const worldX = GROUND_WEAR_ORIGIN + ix * GROUND_WEAR_CELL;
  const worldZ = GROUND_WEAR_ORIGIN + iz * GROUND_WEAR_CELL;
  dirtyChunks.add(grassChunkKey(worldX, worldZ));
}

function grassChunkKey(x: number, z: number): string {
  return `${Math.floor((x - VALLEY_ORIGIN) / GRASS_CHUNK_SIZE)}:${Math.floor((z - VALLEY_ORIGIN) / GRASS_CHUNK_SIZE)}`;
}

function cellAt(ix: number, iz: number): number {
  if (ix < 0 || iz < 0 || ix >= GROUND_WEAR_TEXTURE_SIZE || iz >= GROUND_WEAR_TEXTURE_SIZE) return 0;
  const x = GROUND_WEAR_ORIGIN + ix * GROUND_WEAR_CELL;
  const z = GROUND_WEAR_ORIGIN + iz * GROUND_WEAR_CELL;
  if (Math.hypot(x, z) > GROUND_WEAR_DISK) return 0;
  return cells[iz * GROUND_WEAR_TEXTURE_SIZE + ix] ?? 0;
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
