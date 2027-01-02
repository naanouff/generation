import { Mesh, RenderableComponent, SkinnedMeshComponent, World } from '@naanouff/w3dts-core';
import { describe, expect, it } from 'vitest';
import { CAST } from '../../src/avatar/avatar';
import { hairdoOf } from '../../src/avatar/build';
import { SHAVED, type Hairdo } from '../../src/avatar/hairdo';
import { createHairdresser, markStubble, pieceSpans } from '../../src/mocup/blockout/hairdresser';
import { InhabitantOutfitComponent, outfitSilhouette, wearHairdo, wearOutfit } from '../../src/mocup/blockout/inhabitantOutfit';
import type { SkinnedGlbMesh } from '../../src/mocup/blockout/skinnedGlb';
import { readBody } from '../bodyFixtures';

const people = (sex: 'woman' | 'man') => Array.from({ length: 300 }, (_, index) => ({ id: `visitor:${index}`, sex }));
const QUEUE: Hairdo = { cut: 'cheveux-queue', beard: null, stubble: 0 };
const BEARDED: Hairdo = { cut: 'cheveux-bataille', beard: 'barbe-courte', stubble: 0 };

const sew = (shape: Pick<SkinnedGlbMesh, 'vertices' | 'indices' | 'skinVertexData'>): Mesh =>
  Object.assign(new Mesh(shape.vertices, shape.indices), { skinVertexData: shape.skinVertexData });
const heights = ({ vertices, indices }: Mesh) => [...indices].map((vertex) => vertices[vertex * 20 + 1]!);

describe('the hairdo of a person', () => {
  it('is the same each time, and comes from the sheet for the cast', () => {
    for (const one of people('man')) expect(hairdoOf(one, 3)).toEqual(hairdoOf(one, 3));
    expect(hairdoOf({ id: 'awa', sex: 'woman' }, 3)).toBe(CAST.get('awa')!.hairdo);
    expect(hairdoOf({ id: 'tor', sex: 'man' }, 3)).toBe(CAST.get('tor')!.hairdo);
  });

  it('gives beards and shaved heads to men only', () => {
    for (const { cut, beard, stubble } of people('woman').map((one) => hairdoOf(one, 3))) {
      expect(cut).not.toBeNull();
      expect([beard, stubble]).toEqual([null, 0]);
    }
    const men = people('man').map((one) => hairdoOf(one, 3));
    expect(new Set(men.map(({ cut }) => cut)).size).toBe(3);
    const share = (is: (one: Hairdo) => boolean) => men.filter(is).length / men.length;
    expect(share(({ beard }) => beard !== null)).toBeGreaterThan(0.3);
    expect(share(({ stubble }) => stubble > 0)).toBeGreaterThan(0.1);
    expect(men.some(({ beard, stubble }) => beard !== null && stubble > 0)).toBe(false);
  });
});

describe.each([
  ['corps-f-nu', 'coiffures-f-adulte'],
  ['corps-h-nu', 'coiffures-h-adulte'],
  ['gros-plan/corps-f-nu', 'gros-plan/coiffures-f-adulte'],
  ['gros-plan/corps-h-nu', 'gros-plan/coiffures-h-adulte'],
])('the hair made for %s', (bodyName, hairName) => {
  const body = readBody(bodyName);
  const hair = readBody(hairName);

  it('hangs on the same bones, in the same order', () => {
    expect(hair.jointIndices).toEqual(body.jointIndices);
    expect(hair.inverseBindMatrices).toEqual(body.inverseBindMatrices);
    expect(hair.nodes.map(({ name }) => name)).toEqual(body.nodes.map(({ name }) => name));
  });

  it('is cut into pieces that cover the whole file', () => {
    const [file, folder] = hairName.split('/').reverse() as [string, string?];
    const spans = Object.values(pieceSpans(file, folder !== undefined)!);
    expect(spans.reduce((sum, { indices }) => sum + indices[1], 0)).toBe(hair.indices.length);
    expect(spans.reduce((sum, { vertices }) => sum + vertices[1], 0)).toBe(hair.vertexCount);
  });
});

describe('the close hair', () => {
  const held = (file: string, piece: string, bone: RegExp) => {
    const hair = readBody(`gros-plan/${file}`);
    const skin = new DataView(hair.skinVertexData);
    const [first, count] = pieceSpans(file, true)![piece]!.vertices as [number, number];
    let share = 0;
    for (let slot = first * 32; slot < (first + count) * 32; slot += 32)
      for (let at = slot; at < slot + 16; at += 4) if (bone.test(hair.nodes[hair.jointIndices[skin.getUint32(at, true)]!]!.name)) share += skin.getFloat32(at + 16, true);
    return share / count;
  };

  it.each(['coiffures-f-adulte', 'coiffures-h-adulte'])('lets the ponytail of %s swing, and nothing else', (file) => {
    expect(held(file, 'cheveux-queue', /^Tail/)).toBeGreaterThan(0.1);
    expect(held(file, 'cheveux-bataille', /^Tail/)).toBe(0);
  });

  it('opens the beard with the mouth', () => {
    expect(held('coiffures-h-adulte', 'barbe-courte', /^Jaw$/)).toBeGreaterThan(0.2);
  });

  it('smiles with the beard, and leaves the hair still', () => {
    const { morphs } = readBody('gros-plan/coiffures-h-adulte');
    const pieces = pieceSpans('coiffures-h-adulte', true)!;
    const farthest = (piece: string) => {
      const [first, count] = pieces[piece]!.vertices as [number, number];
      return morphs.get('smile')!.subarray(first * 3, (first + count) * 3).reduce((most, value) => Math.max(most, Math.abs(value)), 0);
    };
    expect(farthest('barbe-courte')).toBeGreaterThan(0.003);
    expect(farthest('cheveux-bataille')).toBe(0);
  });

  it('keeps the place of each point, where the face finds its shapes', () => {
    const hair = readBody('gros-plan/coiffures-h-adulte');
    const pieces = pieceSpans('coiffures-h-adulte', true)!;
    const mesh = createHairdresser(hair, pieces, sew)({ cut: null, beard: 'barbe-courte', stubble: 0 }, null)!;
    expect(mesh.vertices).toBe(hair.vertices);
    expect(mesh.indices.length).toBe(pieces['barbe-courte']!.indices[1]);
    expect(Math.min(...mesh.indices)).toBeGreaterThanOrEqual(pieces['barbe-courte']!.vertices[0]!);
  });
});

describe('the hairdresser', () => {
  const hair = readBody('coiffures-h-adulte');
  const spans = pieceSpans('coiffures-h-adulte')!;

  it('makes one mesh of the hair and the beard, once for all those who wear them', () => {
    const dress = createHairdresser(hair, spans, sew);
    const mesh = dress(BEARDED, null)!;
    expect(mesh.indices.length).toBe(spans['cheveux-bataille']!.indices[1] + spans['barbe-courte']!.indices[1]);
    expect(Math.max(...mesh.indices)).toBeLessThan(mesh.vertices.length / 20);
    expect(mesh.skinVertexData!.byteLength / 32).toBe(mesh.vertices.length / 20);
    expect(dress({ ...BEARDED }, null)).toBe(mesh);
    expect(dress(SHAVED, null)).toBeNull();
  });

  it('keeps under a cap only what comes out below its brim', () => {
    const dress = createHairdresser(hair, spans, sew);
    const [free, under] = [dress(BEARDED, null)!, dress(BEARDED, 1.72)!];
    expect(Math.max(...heights(free))).toBeGreaterThan(1.85);
    expect(Math.max(...heights(under))).toBeLessThanOrEqual(1.72);
    expect(Math.min(...heights(under))).toBe(Math.min(...heights(free)));
  });
});

describe('a body and its hair', () => {
  const plain = readBody('corps-h-nu');
  const hairFile = readBody('coiffures-h-adulte');
  const dressed = () => {
    const world = new World();
    const [person, skin, hair] = [world.createEntity(), world.createEntity(), world.createEntity()];
    const shown = Object.assign(Object.create(RenderableComponent.prototype) as RenderableComponent, { mesh: {} as Mesh });
    const bones = Object.assign(Object.create(SkinnedMeshComponent.prototype) as SkinnedMeshComponent, { jointEntities: [4, 5], jointCount: 2 });
    world.addComponent(hair, shown);
    world.addComponent(hair, bones);
    const body = sew(plain);
    const look = { cloth: null, body, silhouette: body };
    const dress = createHairdresser(hairFile, pieceSpans('coiffures-h-adulte')!, sew);
    const looks = { everyday: look, travel: look, summer: look, winter: { ...look, brim: 1.72 } };
    world.addComponent(person, new InhabitantOutfitComponent(skin, looks, null, { entity: hair, dress, join: sew }));
    wearOutfit(world, person, 'everyday');
    return { world, person, shown, bones, body };
  };

  it('starts shaved, takes the hairdo of a person, and tucks it in the winter cap', () => {
    const { world, person, shown, bones } = dressed();
    expect(bones.jointCount).toBe(0);
    wearHairdo(world, person, BEARDED);
    expect(bones.jointCount).toBe(2);
    expect(shown.castShadow).toBe(false);
    expect(Math.max(...heights(shown.mesh!))).toBeGreaterThan(1.85);
    wearOutfit(world, person, 'winter');
    expect(Math.max(...heights(shown.mesh!))).toBeLessThanOrEqual(1.72);
    wearHairdo(world, person, SHAVED);
    expect(bones.jointCount).toBe(0);
  });

  it('is outlined with its hair when selected', () => {
    const { world, person, body } = dressed();
    expect(outfitSilhouette(world, person)).toBe(body);
    wearHairdo(world, person, QUEUE);
    const outline = outfitSilhouette(world, person)!;
    expect(outline.indices.length).toBe(body.indices.length + pieceSpans('coiffures-h-adulte')!['cheveux-queue']!.indices[1]);
    expect(outfitSilhouette(world, person)).toBe(outline);
  });
});

describe('the stubble', () => {
  const stubbled = (name: string, file = name) => {
    const { vertices, vertexCount } = markStubble(name, readBody(file));
    return Array.from({ length: vertexCount }, (_, vertex) => vertex * 20).filter((at) => vertices[at + 16]! > 1.5).map((at) => [vertices[at]!, vertices[at + 1]!, vertices[at + 2]!]);
  };

  it('covers the jaw of the men who may be shaved, and no other body', () => {
    const jaw = stubbled('corps-h-nu');
    expect(jaw.length).toBeGreaterThan(20);
    for (const [, y] of jaw) {
      expect(y).toBeGreaterThan(1.48);
      expect(y).toBeLessThan(1.7);
    }
    expect(stubbled('corps-h-nu-gros-plan', 'gros-plan/corps-h-nu').length).toBeGreaterThan(jaw.length);
    expect(stubbled('corps-f-nu')).toEqual([]);
    expect(stubbled('corps-tor')).toEqual([]);
  });
});
