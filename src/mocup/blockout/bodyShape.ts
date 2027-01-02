import type { Mesh, ResourceManager, World } from '@naanouff/w3dts-core';
import { PLAIN_SHAPE, shapeOffsets, type FormDeltas, type Shape } from '../../avatar/shape';

const VERTEX_FLOATS = 20;
/** Un vêtement suit les sommets de peau les plus proches, au repos. */
const NEIGHBOURS = 6;

/** Pour chaque sommet du vêtement, ses voisins de peau et leur part. */
export type Grip = { skin: Uint32Array; share: Float32Array };

export function restPositions(vertices: Float32Array): Float32Array {
  const points = new Float32Array((vertices.length / VERTEX_FLOATS) * 3);
  for (let vertex = 0; vertex * VERTEX_FLOATS < vertices.length; vertex += 1) {
    for (let axis = 0; axis < 3; axis += 1) points[vertex * 3 + axis] = vertices[vertex * VERTEX_FLOATS + axis]!;
  }
  return points;
}

/** Une copie des sommets, chacun déplacé. */
export function shiftPositions(vertices: Float32Array, offsets: Float32Array): Float32Array {
  const shifted = vertices.slice();
  for (let at = 0; at < offsets.length; at += 1) shifted[Math.floor(at / 3) * VERTEX_FLOATS + (at % 3)]! += offsets[at]!;
  return shifted;
}

/** Les sommets de peau se parcourent de proche en proche, en hauteur : au-delà du sixième voisin, le reste ne compte plus. */
export function gripSkin(cloth: Float32Array, skin: Float32Array): Grip {
  const count = cloth.length / 3;
  const grip: Grip = { skin: new Uint32Array(count * NEIGHBOURS), share: new Float32Array(count * NEIGHBOURS) };
  const near = new Float64Array(NEIGHBOURS);
  const byHeight = Array.from({ length: skin.length / 3 }, (_, point) => point * 3).sort((a, b) => skin[a + 1]! - skin[b + 1]!);
  for (let vertex = 0; vertex < count; vertex += 1) {
    const start = vertex * NEIGHBOURS;
    near.fill(Infinity);
    const height = cloth[vertex * 3 + 1]!;
    let above = firstAbove(byHeight, skin, height);
    let below = above - 1;
    for (;;) {
      const up = above < byHeight.length ? skin[byHeight[above]! + 1]! - height : Infinity;
      const down = below >= 0 ? height - skin[byHeight[below]! + 1]! : Infinity;
      const gap = Math.min(up, down);
      if (gap === Infinity || gap * gap > near[NEIGHBOURS - 1]!) break;
      const point = up <= down ? byHeight[above++]! : byHeight[below--]!;
      const distance =
        (skin[point]! - cloth[vertex * 3]!) ** 2 +
        (skin[point + 1]! - cloth[vertex * 3 + 1]!) ** 2 +
        (skin[point + 2]! - cloth[vertex * 3 + 2]!) ** 2;
      let place = NEIGHBOURS;
      while (place > 0 && distance < near[place - 1]!) place -= 1;
      if (place === NEIGHBOURS) continue;
      for (let slot = NEIGHBOURS - 1; slot > place; slot -= 1) {
        near[slot] = near[slot - 1]!;
        grip.skin[start + slot] = grip.skin[start + slot - 1]!;
      }
      near[place] = distance;
      grip.skin[start + place] = point / 3;
    }
    const pulls = [...near].map((distance) => (distance === Infinity ? 0 : 1 / (Math.sqrt(distance) + 0.005)));
    const total = pulls.reduce((sum, pull) => sum + pull, 0);
    pulls.forEach((pull, slot) => (grip.share[start + slot] = pull / total));
  }
  return grip;
}

function firstAbove(byHeight: readonly number[], skin: Float32Array, height: number): number {
  let [low, high] = [0, byHeight.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (skin[byHeight[middle]! + 1]! < height) low = middle + 1;
    else high = middle;
  }
  return low;
}

/** Le vêtement garde sa coupe et prend seulement ce que la peau a bougé : `p' = p + Σ part × Δpeau`. */
export function followSkin({ skin, share }: Grip, offsets: Float32Array): Float32Array {
  const moved = new Float32Array((skin.length / NEIGHBOURS) * 3);
  for (let slot = 0; slot < skin.length; slot += 1) {
    const vertex = Math.floor(slot / NEIGHBOURS);
    for (let axis = 0; axis < 3; axis += 1) moved[vertex * 3 + axis]! += share[slot]! * offsets[skin[slot]! * 3 + axis]!;
  }
  return moved;
}

type Garment = { mesh: Mesh; rest: Float32Array; grip: Grip | null };

/** Un corps dont la morphologie se règle, avec les maillages de sa peau et de ses vêtements. */
export class BodyShapeComponent {
  public static readonly componentName = 'BodyShapeComponent';

  /** Vide quand un nouveau maillage attend d’être mis à la forme. */
  public shape: Shape | null = PLAIN_SHAPE;
  public readonly rest: Float32Array;
  public readonly garments: Garment[];

  public constructor(
    public readonly deltas: FormDeltas,
    public readonly skins: readonly Mesh[],
    garments: readonly Mesh[],
    public readonly resourceManager: Pick<ResourceManager, 'updateMesh'>
  ) {
    this.rest = restPositions(skins[0]!.vertices);
    this.garments = [];
    for (const mesh of garments) this.follow(mesh);
    this.shape = PLAIN_SHAPE;
  }

  /** Ajoute ce qui se porte sur la peau : au prochain réglage, il en suit la forme. */
  public follow(mesh: Mesh): void {
    this.garments.push({ mesh, rest: restPositions(mesh.vertices), grip: null });
    this.shape = null;
  }
}

/** Deux corps peuvent partager un vêtement : il est à la forme du dernier servi. */
const fittedTo = new WeakMap<Mesh, BodyShapeComponent>();

export function wearShape(world: World, entity: number, shape: Shape): void {
  const held = world.getComponent(entity, BodyShapeComponent);
  if (!held) return;
  const meshes = [...held.skins, ...held.garments.map(({ mesh }) => mesh)];
  const plain = Object.values(shape).every((amount) => amount === 0);
  const fitted = meshes.every((mesh) => (fittedTo.get(mesh) ?? held) === held);
  if (held.shape === shape && fitted) return;
  held.shape = shape;
  const offsets = shapeOffsets(held.deltas, shape, held.rest.length);
  const place = (mesh: Mesh, rest: Float32Array, moved: Float32Array | null): void => {
    for (let at = 0; at < rest.length; at += 1) {
      mesh.vertices[Math.floor(at / 3) * VERTEX_FLOATS + (at % 3)] = rest[at]! + (moved?.[at] ?? 0);
    }
    fittedTo.set(mesh, held);
    held.resourceManager.updateMesh(mesh);
  };
  for (const mesh of held.skins) place(mesh, held.rest, offsets);
  for (const garment of held.garments) {
    // La prise se cherche une fois, et seulement si la morphologie change.
    if (!plain) garment.grip ??= gripSkin(garment.rest, held.rest);
    place(garment.mesh, garment.rest, plain ? null : followSkin(garment.grip!, offsets));
  }
}
