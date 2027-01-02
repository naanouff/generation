import { Mesh, RenderableComponent, SceneNode, SkinnedMeshComponent, type World } from '@naanouff/w3dts-core';
import type { InhabitantDress } from '../layout';
import { applyMeshVisibility } from './meshVisibility';
import { PLAIN_SHAPE, type Shape } from '../../avatar/shape';
import type { SkinnedGlbMesh } from './skinnedGlb';
import type { Tailor } from './tailor';
import type { Hairdresser } from './hairdresser';
import { SHAVED, type Hairdo } from '../../avatar/hairdo';

/** Une façon d’être habillé : le vêtement montré s’il y en a un, ce qu’on voit du corps dessous, et la forme à entourer. `brim` : le bord d’un bonnet, au-dessus duquel les cheveux se cachent. */
export type Look = { cloth: number | null; clothMesh?: Mesh; body: Mesh; silhouette: Mesh; brim?: number };

type SkinnedShape = Pick<SkinnedGlbMesh, 'vertices' | 'indices' | 'skinVertexData'>;

/** Les cheveux et la barbe d’un corps au crâne nu. `join` coud la forme à entourer avec eux. */
export type Hair = { entity: number; dress: Hairdresser; join: (shape: SkinnedShape) => Mesh };

/** Quatre os puis quatre poids par sommet. */
const SKIN_BYTES = 32;
/** `Tail` : la queue de cheval, qui passe devant toutes les tenues. `Jaw` et `Tongue` : la bouche. */
const BARE_BONES = /^(head|neck|Tail|Jaw|Tongue)|Hand/i;
const ARM_BONES = /Arm|Hand|^Tail/;

/** Les aspects d’un corps, selon ce que porte la personne. Deux peuvent partager un même vêtement. */
export class InhabitantOutfitComponent {
  public static readonly componentName = 'InhabitantOutfitComponent';

  public worn: InhabitantDress | null = null;
  public shape: Shape = PLAIN_SHAPE;
  public hairdo: Hairdo = SHAVED;

  public constructor(
    public readonly body: number,
    public readonly looks: Readonly<Record<InhabitantDress, Look>>,
    /** Sans tailleur, tout le monde garde la carrure du modèle. */
    private readonly tailor: Tailor | null = null,
    /** Un corps qui a ses cheveux dans son modèle n’en porte pas d’autres. */
    public readonly hair: Hair | null = null
  ) {}

  public hairMesh(): Mesh | null {
    const mesh = this.hair?.dress(this.hairdo, this.looks[this.worn ?? 'everyday'].brim ?? null);
    return mesh ? this.fitted(mesh) : null;
  }

  public fitted(mesh: Mesh): Mesh {
    return this.tailor?.(mesh, this.shape) ?? mesh;
  }
}

/** Donne sa carrure à un corps, avec la tenue qu’il porte déjà. */
export function wearBuild(world: World, body: number, shape: Shape): void {
  const held = world.getComponent(body, InhabitantOutfitComponent);
  if (!held || held.shape === shape) return;
  held.shape = shape;
  const { worn } = held;
  held.worn = null;
  if (worn) wearOutfit(world, body, worn);
}

export function wearOutfit(world: World, body: number, worn: InhabitantDress): void {
  const held = world.getComponent(body, InhabitantOutfitComponent);
  if (!held || held.worn === worn) return;
  held.worn = worn;
  const look = held.looks[worn];
  for (const { cloth } of Object.values(held.looks)) if (cloth !== look.cloth) showCloth(world, cloth, false);
  showCloth(world, look.cloth, true);
  const cloth = look.cloth === null ? undefined : world.getComponent(look.cloth, RenderableComponent);
  if (cloth && look.clothMesh) cloth.mesh = held.fitted(look.clothMesh);
  const renderable = world.getComponent(held.body, RenderableComponent);
  if (renderable) renderable.mesh = held.fitted(look.body);
  showHair(world, held);
}

/** Coiffe un corps au crâne nu. */
export function wearHairdo(world: World, body: number, hairdo: Hairdo): void {
  const held = world.getComponent(body, InhabitantOutfitComponent);
  if (!held || held.hairdo === hairdo) return;
  held.hairdo = hairdo;
  showHair(world, held);
}

function showHair(world: World, held: InhabitantOutfitComponent): void {
  if (!held.hair) return;
  const mesh = held.hairMesh();
  // L’ombre du crâne suffit : celle des cheveux demanderait un dessin de plus par personne.
  showCloth(world, held.hair.entity, mesh !== null, false);
  const renderable = world.getComponent(held.hair.entity, RenderableComponent);
  if (renderable && mesh) renderable.mesh = mesh;
}

function showCloth(world: World, cloth: number | null, shown: boolean, castShadow = shown): void {
  if (cloth === null) return;
  // Une tenue rangée ne suit pas les os : une grande colonie en porterait autant de calculs pour rien.
  const skin = world.getComponent(cloth, SkinnedMeshComponent);
  if (skin) skin.jointCount = shown ? skin.jointEntities.length : 0;
  applyMeshVisibility(world, new SceneNode(undefined, world, undefined, undefined, undefined, cloth), shown, castShadow);
}

const hairyOutlines = new WeakMap<Mesh, WeakMap<Mesh, Mesh>>();

/** La forme à entourer, vêtements et cheveux compris. */
export function outfitSilhouette(world: World, body: number): Mesh | null {
  const held = world.getComponent(body, InhabitantOutfitComponent);
  if (!held) return null;
  const outline = held.fitted(held.looks[held.worn ?? 'everyday'].silhouette);
  const hair = held.hairMesh();
  if (!held.hair || !hair) return outline;
  const known = hairyOutlines.get(outline) ?? new WeakMap<Mesh, Mesh>();
  hairyOutlines.set(outline, known);
  const joined = known.get(hair) ?? held.hair.join(joinSkinned(shapeOf(outline), shapeOf(hair)));
  known.set(hair, joined);
  return joined;
}

function shapeOf(mesh: Mesh): SkinnedShape {
  return { vertices: mesh.vertices, indices: Uint32Array.from(mesh.indices), skinVertexData: mesh.skinVertexData! };
}

/** Sous l’encolure en V d’un manteau, la peau se voit : profondeur de la pointe sous l’os du cou, en mètres, et évasement. */
const NECKLINE_DROP = 0.117;
const NECKLINE_SLOPE = 0.8;
/** Le bas du cou, que le col laisse voir : jusqu’où il descend sous l’os du cou, et sa demi-largeur, en mètres. */
const NECK_ROOT_DROP = 0.07;
const NECK_ROOT_WIDTH = 0.146;
/** Derrière ce plan, le col est fermé : la peau du dos passerait dessous, le cou s’y arrête donc plus haut. */
const NECK_ROOT_BACK = -0.05;
const NECK_ROOT_BACK_DROP = 0.02;
const VERTEX_FLOATS = 20;

function inNeckline(vertices: Float32Array, face: readonly number[], tip: number): boolean {
  const middle = (axis: number): number =>
    face.reduce((sum, vertex) => sum + vertices[vertex * VERTEX_FLOATS + axis]!, 0) / face.length;
  // Une grande face qui part vers l’épaule percerait le manteau : tous ses coins doivent tenir près du cou.
  const drop = middle(2) > NECK_ROOT_BACK ? NECK_ROOT_DROP : NECK_ROOT_BACK_DROP;
  const root =
    middle(1) > tip + NECKLINE_DROP - drop &&
    face.every((vertex) => Math.abs(vertices[vertex * VERTEX_FLOATS]!) < NECK_ROOT_WIDTH);
  return root || (middle(2) > 0 && middle(1) > tip + NECKLINE_SLOPE * Math.abs(middle(0)));
}

function boneHeight(body: Pick<SkinnedGlbMesh, 'inverseBindMatrices' | 'jointIndices' | 'nodes'>, name: string): number {
  return restOf(body, name, 1);
}

/** Où est un os au repos, sur un axe : la translation de sa matrice de liaison, remise dans le repère du corps. */
function restOf(body: Pick<SkinnedGlbMesh, 'inverseBindMatrices' | 'jointIndices' | 'nodes'>, name: string, axis: 0 | 1): number {
  const joint = body.jointIndices.findIndex((node) => body.nodes[node]?.name === name);
  if (joint < 0) throw new Error(`Le squelette du personnage n’a pas d’os ${name}.`);
  const bind = body.inverseBindMatrices.subarray(joint * 16, joint * 16 + 16);
  const [x, y, z] = bind.subarray(axis * 4);
  return -(x! * bind[12]! + y! * bind[13]! + z! * bind[14]!);
}

type BoundBody = Pick<SkinnedGlbMesh, 'vertices' | 'indices' | 'skinVertexData' | 'inverseBindMatrices' | 'jointIndices' | 'nodes'>;

/** Dit si un sommet est tenu surtout par ces os. */
function heldBy(body: BoundBody, bones: RegExp): (vertex: number) => boolean {
  const chosen = body.jointIndices.map((node) => bones.test(body.nodes[node]?.name ?? ''));
  const skin = new DataView(body.skinVertexData);
  return (vertex) => {
    let share = 0;
    for (let slot = 0; slot < 4; slot += 1) {
      const offset = vertex * SKIN_BYTES + slot * 4;
      if (chosen[skin.getUint32(offset, true)]) share += skin.getFloat32(offset + 16, true);
    }
    return share > 0.5;
  };
}

function keptFaces(body: BoundBody, keeps: (face: readonly number[]) => boolean): Uint32Array {
  const kept: number[] = [];
  for (let corner = 0; corner < body.indices.length; corner += 3) {
    const face = [...body.indices.subarray(corner, corner + 3)];
    if (keeps(face)) kept.push(...face);
  }
  return Uint32Array.from(kept);
}

/** Sous une tunique sans manches, seuls le ventre et le haut des cuisses se cachent : en part du genou et du cou. */
const TUNIC_FROM_KNEE = 1.3;
const TUNIC_TO_NECK = 0.81;

/** La peau peut dépasser un peu d’une bretelle ou rester loin dessous, en mètres. Près du bord du tissu, elle se montre. */
const STRAP = { over: 0.035, under: 0.07, border: 0.025 };

type Cloth = Pick<SkinnedGlbMesh, 'vertices' | 'indices'>;

/** Dit si un point est recouvert par le tissu, vu d’en haut : quand le bras bouge, l’épaule percerait la bretelle. */
function coveredByStrap({ vertices, indices }: Cloth, from: number): (x: number, y: number, z: number) => boolean {
  const at = (corner: number): [number, number, number] => {
    const start = indices[corner]! * VERTEX_FLOATS;
    return [vertices[start]!, vertices[start + 1]!, vertices[start + 2]!];
  };
  const faces = Array.from({ length: indices.length / 3 }, (_, face) => [at(face * 3), at(face * 3 + 1), at(face * 3 + 2)] as const).filter(
    (corners) => corners.some(([, y]) => y > from - STRAP.over)
  );
  const hit = (x: number, y: number, z: number): boolean =>
    faces.some(([a, b, c]) => {
      if (x < Math.min(a[0], b[0], c[0]) || x > Math.max(a[0], b[0], c[0])) return false;
      const area = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
      if (Math.abs(area) < 1e-9) return false;
      const u = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / area;
      const v = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / area;
      if (u < 0 || v < 0 || u + v > 1) return false;
      const above = a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]) - y;
      return above > -STRAP.over && above < STRAP.under;
    });
  const { border } = STRAP;
  return (x, y, z) => hit(x, y, z) && hit(x - border, y, z) && hit(x + border, y, z) && hit(x, y, z - border) && hit(x, y, z + border);
}

/** Les faces qui restent visibles sous la tenue d’été : bras, jambes, tête et haut du buste, sauf sous les bretelles. */
export function sleevelessIndices(body: BoundBody, cloth: Cloth): Uint32Array {
  const low = boneHeight(body, 'LeftLeg') * TUNIC_FROM_KNEE;
  const high = boneHeight(body, 'neck') * TUNIC_TO_NECK;
  const arm = heldBy(body, ARM_BONES);
  const bare = heldBy(body, BARE_BONES);
  const strap = coveredByStrap(cloth, high);
  const known = new Map<number, boolean>();
  const hidden = (vertex: number): boolean => {
    if (!known.has(vertex)) {
      const [x, y, z] = body.vertices.subarray(vertex * VERTEX_FLOATS, vertex * VERTEX_FLOATS + 3) as unknown as [number, number, number];
      known.set(vertex, y > high && !bare(vertex) && strap(x, y, z));
    }
    return known.get(vertex)!;
  };
  return keptFaces(body, (face) => {
    if (face.every(hidden)) return false;
    const height = face.reduce((sum, vertex) => sum + body.vertices[vertex * VERTEX_FLOATS + 1]!, 0) / face.length;
    return height <= low || height >= high || face.some(arm);
  });
}

/** De près, on voit dans une manche large : la peau y continue sur cette longueur avant le poignet, en mètres. */
export const SLEEVE_DEPTH = 0.16;

/** Les faces tenues par la tête, le cou ou les mains, et celles de l’encolure : le reste se cache sous la tenue. `sleeve` : ce qui reste de l’avant-bras. */
export function bareIndices(body: BoundBody, sleeve = 0): Uint32Array {
  const from = restOf(body, 'LeftHand', 0) - sleeve;
  const tip = boneHeight(body, 'neck') - NECKLINE_DROP;
  const bare = heldBy(body, BARE_BONES);
  const inSleeve = (vertex: number): boolean => sleeve > 0 && Math.abs(body.vertices[vertex * VERTEX_FLOATS]!) > from;
  return keptFaces(body, (face) => face.some(bare) || face.every(inSleeve) || inNeckline(body.vertices, face, tip));
}

/** Deux formes sur les mêmes os, réunies en une. */
export function joinSkinned(first: SkinnedShape, second: SkinnedShape): SkinnedShape {
  const start = first.skinVertexData.byteLength / SKIN_BYTES;
  const vertices = new Float32Array(first.vertices.length + second.vertices.length);
  vertices.set(first.vertices);
  vertices.set(second.vertices, first.vertices.length);
  const skin = new Uint8Array(first.skinVertexData.byteLength + second.skinVertexData.byteLength);
  skin.set(new Uint8Array(first.skinVertexData));
  skin.set(new Uint8Array(second.skinVertexData), first.skinVertexData.byteLength);
  return {
    vertices,
    indices: Uint32Array.from([...first.indices, ...second.indices.map((index) => index + start)]),
    skinVertexData: skin.buffer,
  };
}
