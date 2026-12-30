import { Mesh, RenderableComponent, SceneNode, SkinnedMeshComponent, type World } from '@naanouff/w3dts-core';
import { applyMeshVisibility } from './meshVisibility';
import type { SkinnedGlbMesh } from './skinnedGlb';

/** Un corps sous une tenue qui le couvre : entier sans elle, tête et mains seules avec elle. */
export type CoveredBody = { entity: number; whole: Mesh; bare: Mesh; silhouette: Mesh };

type SkinnedShape = Pick<SkinnedGlbMesh, 'vertices' | 'indices' | 'skinVertexData'>;

/** Quatre os puis quatre poids par sommet. */
const SKIN_BYTES = 32;
const BARE_BONES = /^(head|neck)|Hand/i;

/** La tenue de peau d’un corps : cousue sur ses os, visible dès que son porteur en a une. */
export class InhabitantOutfitComponent {
  public static readonly componentName = 'InhabitantOutfitComponent';

  public worn: boolean | null = null;

  public constructor(
    public readonly outfit: number,
    public readonly covered: CoveredBody | null = null
  ) {}
}

export function wearOutfit(world: World, body: number, worn: boolean): void {
  const held = world.getComponent(body, InhabitantOutfitComponent);
  if (!held || held.worn === worn) return;
  held.worn = worn;
  // Une tenue rangée ne suit pas les os : une grande colonie en porterait autant de calculs pour rien.
  const skin = world.getComponent(held.outfit, SkinnedMeshComponent);
  if (skin) skin.jointCount = worn ? skin.jointEntities.length : 0;
  applyMeshVisibility(world, new SceneNode(undefined, world, undefined, undefined, undefined, held.outfit), worn);
  if (!held.covered) return;
  const renderable = world.getComponent(held.covered.entity, RenderableComponent);
  if (renderable) renderable.mesh = worn ? held.covered.bare : held.covered.whole;
}

/** La forme à entourer quand la personne porte une tenue qui la couvre. */
export function outfitSilhouette(world: World, body: number): Mesh | null {
  const held = world.getComponent(body, InhabitantOutfitComponent);
  return held?.covered ? (held.worn ? held.covered.silhouette : held.covered.whole) : null;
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

/** Les faces tenues par la tête, le cou ou les mains, et celles de l’encolure : le reste se cache sous la tenue. */
export function bareIndices(body: Pick<SkinnedGlbMesh, 'vertices' | 'indices' | 'skinVertexData' | 'inverseBindMatrices' | 'jointIndices' | 'nodes'>): Uint32Array {
  const tip = boneHeight(body, 'neck') - NECKLINE_DROP;
  const bare = body.jointIndices.map((node) => BARE_BONES.test(body.nodes[node]?.name ?? ''));
  const skin = new DataView(body.skinVertexData);
  const shows = (vertex: number): boolean => {
    let share = 0;
    for (let slot = 0; slot < 4; slot += 1) {
      const offset = vertex * SKIN_BYTES + slot * 4;
      if (bare[skin.getUint32(offset, true)]) share += skin.getFloat32(offset + 16, true);
    }
    return share > 0.5;
  };
  const kept: number[] = [];
  for (let corner = 0; corner < body.indices.length; corner += 3) {
    const face = [...body.indices.subarray(corner, corner + 3)];
    if (face.some(shows) || inNeckline(body.vertices, face, tip)) kept.push(...face);
  }
  return Uint32Array.from(kept);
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
