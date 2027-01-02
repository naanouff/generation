import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { RenderableComponent, SkinnedMeshComponent, World, type Mesh } from '@naanouff/w3dts-core';
import { describe, expect, it } from 'vitest';
import {
  bareIndices,
  InhabitantOutfitComponent,
  joinSkinned,
  outfitSilhouette,
  sleevelessIndices,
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
    world.addComponent(body, new InhabitantOutfitComponent(body, { everyday: look(null), winter: look(outfit), summer: look(outfit), travel: look(null) }));

    wearOutfit(world, body, 'everyday');
    expect(skin.jointCount).toBe(0);
    wearOutfit(world, body, 'winter');
    expect(skin.jointCount).toBe(3);
    wearOutfit(world, body, 'summer');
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
  ['h-adulte', 'tenue-ete-h-adulte'],
  ['f-adulte', 'tenue-ete-f-adulte'],
  ['h-adolescent', 'tenue-ete-h-adolescent'],
  ['f-adolescente', 'tenue-ete-f-adolescente'],
  ['h-ancien', 'tenue-ete-h-adulte'],
  ['f-ancienne', 'tenue-ete-f-adulte'],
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

  it.runIf(cloth.startsWith('tenue-ete'))('keeps the arms and the lower legs in sight under a sleeveless tunic, and hides the belly', () => {
    const middles = (indices: Uint32Array) =>
      Array.from({ length: indices.length / 3 }, (_, face) => {
        const corners = [0, 1, 2].map((corner) => indices[face * 3 + corner]! * 20);
        return [0, 1].map((axis) => corners.reduce((sum, at) => sum + body.vertices[at + axis]!, 0) / 3);
      });
    const all = middles(body.indices);
    const seen = middles(sleevelessIndices(body, outfit));
    const count = (faces: number[][], keeps: (x: number, y: number) => boolean) => faces.filter(([x, y]) => keeps(Math.abs(x!), y!)).length;
    const lowerLeg = (_: number, y: number) => y < 0.33;
    const arm = (x: number) => x > 0.35;
    expect(count(seen, lowerLeg)).toBe(count(all, lowerLeg));
    expect(count(seen, arm)).toBe(count(all, arm));
    const waist = (x: number, y: number) => x < 0.1 && y > 0.7 && y < 0.9;
    expect(count(all, waist)).toBeGreaterThan(0);
    expect(count(seen, waist)).toBe(0);
  });

  it('shows the head and hands under the outfit, and the whole body without it', () => {
    const world = new World();
    const [person, skin, cloth] = [world.createEntity(), world.createEntity(), world.createEntity()];
    const [whole, bare, silhouette] = ['whole', 'bare', 'silhouette'].map((name) => ({ name }) as unknown as Mesh);
    const renderable = Object.assign(Object.create(RenderableComponent.prototype) as RenderableComponent, { mesh: whole });
    world.addComponent(skin, renderable);
    world.addComponent(
      person,
      new InhabitantOutfitComponent(skin, {
        everyday: look(null, whole!),
        winter: look(cloth, bare!, silhouette!),
        summer: look(cloth, bare!, silhouette!),
        travel: look(null, whole!),
      })
    );

    wearOutfit(world, person, 'winter');
    expect(renderable.mesh).toBe(bare);
    expect(outfitSilhouette(world, person)).toBe(silhouette);
    wearOutfit(world, person, 'everyday');
    expect(renderable.mesh).toBe(whole);
    expect(outfitSilhouette(world, person)).toBe(whole);
  });

  it('swaps the travel clothes for the warm outfit, then for the light one', () => {
    const world = new World();
    const [person, skin, travel, hides, light] = [world.createEntity(), world.createEntity(), world.createEntity(), world.createEntity(), world.createEntity()];
    const clothes = [travel, hides, light].map((entity) => {
      const component = Object.assign(Object.create(SkinnedMeshComponent.prototype) as SkinnedMeshComponent, { jointEntities: [4, 5], jointCount: 2 });
      world.addComponent(entity, component);
      return component;
    });
    world.addComponent(person, new InhabitantOutfitComponent(skin, { everyday: look(travel), winter: look(hides), summer: look(light), travel: look(travel) }));

    const followed = () => clothes.map(({ jointCount }) => jointCount);
    wearOutfit(world, person, 'everyday');
    expect(followed()).toEqual([2, 0, 0]);
    wearOutfit(world, person, 'winter');
    expect(followed()).toEqual([0, 2, 0]);
    wearOutfit(world, person, 'summer');
    expect(followed()).toEqual([0, 0, 2]);
  });

  it('joins two shapes without mixing their points', () => {
    const joined = joinSkinned(body, outfit);
    expect(joined.indices.length).toBe(body.indices.length + outfit.indices.length);
    expect(joined.indices[body.indices.length]).toBe(outfit.indices[0]! + body.vertexCount);
    expect(joined.skinVertexData.byteLength).toBe((body.vertexCount + outfit.vertexCount) * 32);
  });
});
