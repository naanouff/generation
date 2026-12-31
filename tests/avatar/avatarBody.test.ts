import { Material, World, type ShaderGraph } from '@naanouff/w3dts-core';
import { describe, expect, it, vi } from 'vitest';
import pbrGraph from '../../public/shader-graphs/PBRGraph.json';
import { avatarOf, CAST, skinTint } from '../../src/avatar/avatar';
import { createColony, type Person } from '../../src/game/colony';
import { AvatarComponent, createAvatarGraph, statureOf, wearAvatar } from '../../src/mocup/blockout/avatarBody';
import { createInhabitantBodies, syncInhabitantBodies } from '../../src/mocup/blockout/inhabitants';

function dressedBody(world: World) {
  const entity = world.createEntity();
  const updateMaterialUniforms = vi.fn();
  const material = { properties: new Map() } as unknown as Material;
  world.addComponent(entity, new AvatarComponent(material, { updateMaterialUniforms }));
  return { entity, material, updateMaterialUniforms };
}

describe('the avatar a body wears', () => {
  it('recolours and resizes the body without touching its mesh or texture', () => {
    const world = new World();
    const { entity, material, updateMaterialUniforms } = dressedBody(world);
    const avatar = { skin: 1, hair: -1, red: 0, eyes: 0, stature: 1 };
    wearAvatar(world, entity, avatar);
    expect(material.properties.get('skinTint')).toEqual([...skinTint(avatar), 1]);
    expect([...material.properties.keys()]).toEqual(['skinTint', 'hairTint', 'eyeTint']);
    expect(updateMaterialUniforms).toHaveBeenCalledWith(material);
    expect(statureOf(world, entity)).toBeCloseTo(1.05);
  });

  it('gives each person their own avatar, and a new one when another game opens', () => {
    const world = new World();
    const bodies = createInhabitantBodies(() => dressedBody(world).entity);
    const worn = (index: number) => world.getComponent(bodies.entities[index]!, AvatarComponent)!.avatar;
    const colony = createColony(1);
    const child: Person = { ...colony.people[0]!, id: 'born:2', age: 'child', parents: { mother: 'awa', father: 'tor' } };
    const people = [...colony.people, child];

    syncInhabitantBodies(world, bodies, people, 1);
    expect([worn(0), worn(1)]).toEqual([CAST.get('awa')!.avatar, CAST.get('tor')!.avatar]);
    expect(worn(2)).toEqual(avatarOf(child, people, 1));

    const first = bodies.entities[2];
    syncInhabitantBodies(world, bodies, [...colony.people, { ...child, age: 'adolescent' }], 1);
    expect(bodies.entities[2]).not.toBe(first);
    expect(worn(2)).toEqual(avatarOf(child, people, 1));

    syncInhabitantBodies(world, bodies, [...colony.people, { ...child, age: 'adolescent' }], 2);
    expect(worn(2)).toEqual(avatarOf(child, people, 2));
  });

  it('recolours the paint before the light', () => {
    const graph = createAvatarGraph(pbrGraph as unknown as ShaderGraph);
    const into = (node: string, socket: string) =>
      graph.connections.filter((edge) => edge.toNodeId === node && edge.toSocketId === socket).map((edge) => edge.fromNodeId);
    expect(into('master', 'albedo')).toEqual(['avatar_fn']);
    expect(into('avatar_fn', 'color')).toEqual(['multiply_color']);
    expect(into('avatar_fn', 'skinTint')).toEqual(['skinTint_prop']);
    expect(into('avatar_fn', 'hairTint')).toEqual(['hairTint_prop']);
    expect(into('avatar_fn', 'eyeTint')).toEqual(['eyeTint_prop']);
  });

  it('lets each part of the body shine in its own way', () => {
    const graph = createAvatarGraph(pbrGraph as unknown as ShaderGraph);
    const into = (node: string, socket: string) =>
      graph.connections.filter((edge) => edge.toNodeId === node && edge.toSocketId === socket).map((edge) => edge.fromNodeId);
    expect(into('master', 'roughness_factor')).toEqual(['avatar_rough_fn']);
    expect(into('avatar_rough_fn', 'roughness')).toEqual(['rough_prop']);
    expect(into('avatar_rough_fn', 'surface')).toEqual(['avatar_surface']);
    expect(into('master', 'emission')).toEqual(['avatar_glint_fn']);
    expect(into('avatar_glint_fn', 'emission')).toEqual(['mult_emis']);
    expect(into('avatar_glint_fn', 'surface')).toEqual(['avatar_surface']);
    expect(into('master', 'vertex_color')).toEqual([]);
  });
});
