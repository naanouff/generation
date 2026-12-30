import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { RenderableComponent, SkinnedMeshComponent, World, type Mesh } from '@naanouff/w3dts-core';
import { describe, expect, it } from 'vitest';
import {
  bareIndices,
  InhabitantOutfitComponent,
  joinSkinned,
  outfitSilhouette,
  wearOutfit,
} from '../src/mocup/blockout/inhabitantOutfit';
import { parseSkinnedGlb } from '../src/mocup/blockout/skinnedGlb';

const look = (cloth: number | null, body = {} as Mesh, silhouette = body) => ({ cloth, body, silhouette });

describe('hide outfit', () => {
  it('follows the bones only while someone wears it', () => {
    const world = new World();
    const body = world.createEntity();
    const outfit = world.createEntity();
    const skin = Object.assign(Object.create(SkinnedMeshComponent.prototype) as SkinnedMeshComponent, {
      jointEntities: [4, 5, 6],
      jointCount: 3,
    });
    world.addComponent(outfit, skin);
    world.addComponent(body, new InhabitantOutfitComponent(body, look(null), look(outfit)));

    wearOutfit(world, body, false);
    expect(skin.jointCount).toBe(0);
    wearOutfit(world, body, true);
    expect(skin.jointCount).toBe(3);
  });
});

describe.each([
  ['h-adulte', 'tenue-peau-h-adulte'],
  ['f-adulte', 'tenue-peau-f-adulte'],
  ['h-adolescent', 'tenue-peau-h-adolescent'],
  ['f-adolescente', 'tenue-peau-f-adolescente'],
  ['h-enfant', 'tenue-peau-h-enfant'],
  ['f-enfant', 'tenue-peau-f-enfant'],
  ['h-ancien', 'tenue-peau-h-adulte'],
  ['f-ancienne', 'tenue-peau-f-adulte'],
  ['h-adulte', 'tenue-voyage-h-adulte'],
  ['f-adulte', 'tenue-voyage-f-adulte'],
])('body %s under %s', (person, cloth) => {
  const load = (name: string) => {
    const bytes = readFileSync(fileURLToPath(new URL(`../public/models/${name}`, import.meta.url)));
    return parseSkinnedGlb(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
  };
  const body = load(`corps-${person}.glb`);
  const outfit = load(`${cloth}.glb`);

  it('shares the bones of the body, in the same order', () => {
    expect(outfit.jointIndices).toEqual(body.jointIndices);
    expect(outfit.inverseBindMatrices).toEqual(body.inverseBindMatrices);
  });

  it('leaves only the head and the hands bare', () => {
    const bare = bareIndices(body);
    expect(bare.length).toBeGreaterThan(0);
    expect(bare.length).toBeLessThan(body.indices.length);
    for (const vertex of bare) {
      const height = body.vertices[vertex * 20 + 1]!;
      expect(height).toBeGreaterThan(person.endsWith('enfant') ? 1.04 : 1.2);
    }
  });

  it('shows the head and hands under the outfit, and the whole body without it', () => {
    const world = new World();
    const [person, skin, cloth] = [world.createEntity(), world.createEntity(), world.createEntity()];
    const [whole, bare, silhouette] = ['whole', 'bare', 'silhouette'].map((name) => ({ name }) as unknown as Mesh);
    const renderable = Object.assign(Object.create(RenderableComponent.prototype) as RenderableComponent, { mesh: whole });
    world.addComponent(skin, renderable);
    world.addComponent(
      person,
      new InhabitantOutfitComponent(skin, look(null, whole!), look(cloth, bare!, silhouette!))
    );

    wearOutfit(world, person, true);
    expect(renderable.mesh).toBe(bare);
    expect(outfitSilhouette(world, person)).toBe(silhouette);
    wearOutfit(world, person, false);
    expect(renderable.mesh).toBe(whole);
    expect(outfitSilhouette(world, person)).toBe(whole);
  });

  it('swaps the travel clothes for the hide outfit', () => {
    const world = new World();
    const [person, skin, travel, hides] = [world.createEntity(), world.createEntity(), world.createEntity(), world.createEntity()];
    const clothes = [travel, hides].map((entity) => {
      const component = Object.assign(Object.create(SkinnedMeshComponent.prototype) as SkinnedMeshComponent, { jointEntities: [4, 5], jointCount: 2 });
      world.addComponent(entity, component);
      return component;
    });
    world.addComponent(person, new InhabitantOutfitComponent(skin, look(travel), look(hides)));

    wearOutfit(world, person, false);
    expect(clothes.map(({ jointCount }) => jointCount)).toEqual([2, 0]);
    wearOutfit(world, person, true);
    expect(clothes.map(({ jointCount }) => jointCount)).toEqual([0, 2]);
  });

  it('joins two shapes without mixing their points', () => {
    const joined = joinSkinned(body, outfit);
    expect(joined.indices.length).toBe(body.indices.length + outfit.indices.length);
    expect(joined.indices[body.indices.length]).toBe(outfit.indices[0]! + body.vertexCount);
    expect(joined.skinVertexData.byteLength).toBe((body.vertexCount + outfit.vertexCount) * 32);
  });
});
