import { TransformComponent, World } from '@naanouff/w3dts-core';
import { describe, expect, it } from 'vitest';
import { createColony, type Colony, type Person } from '../src/game/colony';
import { bodyOf } from '../src/gameView/inhabitantBody';
import { createInhabitantBodies, restingBodies, syncInhabitantBodies } from '../src/mocup/blockout/inhabitants';
import type { InhabitantBody } from '../src/mocup/layout';
import { createSettledColony } from './support/settledCamp';

function camp() {
  const world = new World();
  const spawned: Array<{ body: InhabitantBody; entity: number }> = [];
  const bodies = createInhabitantBodies((body, place) => {
    const entity = world.createEntity();
    const transform = new TransformComponent();
    transform.position[0] = place.x;
    transform.position[2] = place.z;
    world.addComponent(entity, transform);
    spawned.push({ body, entity });
    return entity;
  });
  const place = (entity: number | undefined) => world.getComponent(entity!, TransformComponent)!.position;
  return { world, bodies, spawned, place, sync: (colony: Colony) => syncInhabitantBodies(world, bodies, colony.people, colony.seed) };
}

const withPeople = (colony: Colony, people: Person[]): Colony => ({ ...colony, people });
const child = (of: Colony): Person => ({
  ...of.people[0]!,
  id: 'born:2',
  sex: 'man',
  age: 'child',
  parents: { mother: 'awa', father: 'tor' },

});

describe('the bodies of the camp', () => {
  it('gives each person the body of their sex and age', () => {
    const { spawned, sync } = camp();
    sync(createSettledColony(1));
    expect(spawned.map(({ body }) => body)).toEqual([
      'corps-awa',
      'corps-h-adolescent',
      'corps-f-adolescente',
      'corps-tor',
      'corps-h-enfant',
      'corps-f-enfant',
    ]);
    expect(bodyOf({ id: 'born:9', sex: 'woman', age: 'elder' })).toBe('corps-f-ancienne');
    expect(bodyOf({ id: 'born:9', sex: 'man', age: 'elder' })).toBe('corps-h-ancien');
  });

  it('gives Awa and Tor their own body until they grow old, and nobody else', () => {
    expect(bodyOf({ id: 'awa', sex: 'woman', age: 'adult' })).toBe('corps-awa');
    expect(bodyOf({ id: 'tor', sex: 'man', age: 'adult' })).toBe('corps-tor');
    expect(bodyOf({ id: 'tor', sex: 'man', age: 'elder' })).toBe('corps-h-ancien');
    expect(bodyOf({ id: 'born:2', sex: 'man', age: 'adult' })).toBe('corps-h-adulte');
  });

  it('keeps the travel clothes of an adult who came from elsewhere, until they grow old', () => {
    expect(bodyOf({ id: 'born:9', sex: 'woman', age: 'adult', arrivedOn: 30 })).toBe('corps-f-passante');
    expect(bodyOf({ id: 'born:9', sex: 'man', age: 'adult', arrivedOn: 30 })).toBe('corps-h-passant');
    expect(bodyOf({ id: 'born:9', sex: 'man', age: 'elder', arrivedOn: 30 })).toBe('corps-h-ancien');
  });

  it('brings a newborn in beside the mother, without moving anyone', () => {
    const { bodies, spawned, place, sync } = camp();
    const colony = createColony(1);
    sync(colony);
    const [awa, tor] = bodies.entities;
    place(awa)[0] = 7;
    place(awa)[2] = -3;
    sync(withPeople(colony, [...colony.people, child(colony)]));
    expect(spawned).toHaveLength(3);
    expect(bodies.entities.slice(0, 2)).toEqual([awa, tor]);
    expect([place(bodies.entities[2])[0], place(bodies.entities[2])[2]]).toEqual([7, -3]);
  });

  it('changes the body where the person stands when they grow up', () => {
    const { bodies, place, sync } = camp();
    const colony = createColony(1);
    const small = child(colony);
    sync(withPeople(colony, [...colony.people, small]));
    const before = bodies.entities[2]!;
    place(before)[0] = 4;
    sync(withPeople(colony, [...colony.people, { ...small, age: 'adolescent' }]));
    const after = bodies.entities[2]!;
    expect(after).not.toBe(before);
    expect(place(after)[0]).toBe(4);
    expect(restingBodies(bodies)).toEqual([before]);
  });

  it('puts the dead away and uses their body again for the next person', () => {
    const { world, bodies, spawned, sync } = camp();
    const colony = createColony(1);
    const small = child(colony);
    sync(withPeople(colony, [...colony.people, small]));
    const body = bodies.entities[2]!;
    const gone = { ...small, alive: false };
    sync(withPeople(colony, [...colony.people, gone]));
    expect(bodies.entities[2]).toBeUndefined();
    expect(world.getComponent(body, TransformComponent)!.scale[1]).toBe(0);
    sync(withPeople(colony, [...colony.people, gone, { ...small, id: 'born:3' }]));
    expect(bodies.entities[3]).toBe(body);
    expect(restingBodies(bodies)).toEqual([]);
    expect(spawned).toHaveLength(3);
  });

  it('starts a new game with the two first bodies only', () => {
    const { bodies, spawned, sync } = camp();
    sync(createSettledColony(1));
    sync(createColony(2));
    expect(bodies.entities).toHaveLength(2);
    expect(restingBodies(bodies)).toHaveLength(4);
    expect(spawned).toHaveLength(6);
  });

  it('loads a late model on demand when the game asks for it early', () => {
    const world = new World();
    const ready = new Set<InhabitantBody>(['corps-awa', 'corps-tor']);
    const asked = new Set<InhabitantBody>();
    const bodies = createInhabitantBodies((body) => {
      if (!ready.has(body)) {
        asked.add(body);
        return undefined;
      }
      const entity = world.createEntity();
      world.addComponent(entity, new TransformComponent());
      return entity;
    });
    const colony = createColony(1);
    const grown = withPeople(colony, [{ ...colony.people[0]!, age: 'elder' }, colony.people[1]!, child(colony)]);
    syncInhabitantBodies(world, bodies, colony.people, 1);
    const awa = bodies.entities[0];

    syncInhabitantBodies(world, bodies, grown.people, 1);
    expect([...asked]).toEqual(['corps-f-ancienne', 'corps-h-enfant']);
    expect(bodies.entities[0]).toBe(awa);
    expect(bodies.entities[2]).toBeUndefined();

    ready.add('corps-f-ancienne').add('corps-h-enfant');
    syncInhabitantBodies(world, bodies, grown.people, 1);
    expect(bodies.entities[0]).not.toBe(awa);
    expect(bodies.entities[2]).toBeDefined();
  });
});
