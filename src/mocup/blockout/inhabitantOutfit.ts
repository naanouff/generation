import { Mesh, RenderableComponent, SceneNode, SkinnedMeshComponent, type World } from '@naanouff/w3dts-core';
import type { InhabitantDress } from '../layout';
import { applyMeshVisibility } from './meshVisibility';
import type { SkinnedGlbMesh } from './skinnedGlb';

/** Une façon d’être habillé : le vêtement montré s’il y en a un, ce qu’on voit du corps dessous, et la forme à entourer. */
export type Look = { cloth: number | null; body: Mesh; silhouette: Mesh };

type SkinnedShape = Pick<SkinnedGlbMesh, 'vertices' | 'indices' | 'skinVertexData'>;

/** Quatre os puis quatre poids par sommet. */
const SKIN_BYTES = 32;
const BARE_BONES = /^(head|neck)|Hand/i;
const ARM_BONES = /Arm|Hand/;

/** Les aspects d’un corps, selon ce que porte la personne. Deux peuvent partager un même vêtement. */
export class InhabitantOutfitComponent {
  public static readonly componentName = 'InhabitantOutfitComponent';

  public worn: InhabitantDress | null = null;

  public constructor(
    public readonly body: number,
    public readonly looks: Readonly<Record<InhabitantDress, Look>>
  ) {}
}

export function wearOutfit(world: World, body: number, worn: InhabitantDress): void {
  const held = world.getComponent(body, InhabitantOutfitComponent);
  if (!held || held.worn === worn) return;
  held.worn = worn;
  const look = held.looks[worn];
  for (const { cloth } of Object.values(held.looks)) if (cloth !== look.cloth) showCloth(world, cloth, false);
  showCloth(world, look.cloth, true);
  const renderable = world.getComponent(held.body, RenderableComponent);
  if (renderable) renderable.mesh = look.body;
}

function showCloth(world: World, cloth: number | null, shown: boolean): void {
  if (cloth === null) return;
  // Une tenue rangée ne suit pas les os : une grande colonie en porterait autant de calculs pour rien.
  const skin = world.getComponent(cloth, SkinnedMeshComponent);
  if (skin) skin.jointCount = shown ? skin.jointEntities.length : 0;
  applyMeshVisibility(world, new SceneNode(undefined, world, undefined, undefined, undefined, cloth), shown);
}

/** La forme à entourer, vêtements compris. */
export function outfitSilhouette(world: World, body: number): Mesh | null {
  const held = world.getComponent(body, InhabitantOutfitComponent);
  if (!held) return null;
  return held.looks[held.worn ?? 'everyday'].silhouette;
}

/** Sous l’encolure en V d’un manteau, la peau se voit : profondeur de la pointe sous l’os du cou, en mètres, et évasement. */
const NECKLINE_DROP = 0.117;
const NECKLINE_SLOPE = 0.8;
const VERTEX_FLOATS = 20;

function inNeckline(vertices: Float32Array, face: readonly number[], tip: number): boolean {
  const middle = (axis: number): number =>
    face.reduce((sum, vertex) => sum + vertices[vertex * VERTEX_FLOATS + axis]!, 0) / face.length;
  return middle(2) > 0 && middle(1) > tip + NECKLINE_SLOPE * Math.abs(middle(0));
}

/** Hauteur d’un os au repos : la translation de sa matrice de liaison, remise dans le repère du corps. */
function boneHeight(body: Pick<SkinnedGlbMesh, 'inverseBindMatrices' | 'jointIndices' | 'nodes'>, name: string): number {
  const joint = body.jointIndices.findIndex((node) => body.nodes[node]?.name === name);
  if (joint < 0) throw new Error(`Le squelette du personnage n’a pas d’os ${name}.`);
  const bind = body.inverseBindMatrices.subarray(joint * 16, joint * 16 + 16);
  return -(bind[4]! * bind[12]! + bind[5]! * bind[13]! + bind[6]! * bind[14]!);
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

/** Les faces qui restent visibles sous la tenue d’été : bras, jambes, tête et haut du buste. */
export function sleevelessIndices(body: BoundBody): Uint32Array {
  const low = boneHeight(body, 'LeftLeg') * TUNIC_FROM_KNEE;
  const high = boneHeight(body, 'neck') * TUNIC_TO_NECK;
  const arm = heldBy(body, ARM_BONES);
  return keptFaces(body, (face) => {
    const height = face.reduce((sum, vertex) => sum + body.vertices[vertex * VERTEX_FLOATS + 1]!, 0) / face.length;
    return height <= low || height >= high || face.some(arm);
  });
}

/** Les faces tenues par la tête, le cou ou les mains, et celles de l’encolure : le reste se cache sous la tenue. */
export function bareIndices(body: BoundBody): Uint32Array {
  const tip = boneHeight(body, 'neck') - NECKLINE_DROP;
  const bare = heldBy(body, BARE_BONES);
  return keptFaces(body, (face) => face.some(bare) || inNeckline(body.vertices, face, tip));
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
