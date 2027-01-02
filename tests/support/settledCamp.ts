import type { Colony, Person } from '../../src/game/colony';
import { createColony } from '../../src/game/colony';
import { CAMP_POINTS, type StructureInstance } from '../../src/game/model/campPreset';
import { createGame } from '../../src/game/step';

const SETTLED_PEOPLE = [
  { id: 'awa', name: 'Awa', sex: 'woman', age: 'adult', bornYear: -2 },
  { id: 'lio', name: 'Lio', sex: 'man', age: 'adolescent', bornYear: -1 },
  { id: 'nia', name: 'Nia', sex: 'woman', age: 'adolescent', bornYear: -1 },
  { id: 'tor', name: 'Tor', sex: 'man', age: 'adult', bornYear: -2 },
  { id: 'sami', name: 'Sami', sex: 'man', age: 'child', bornYear: 0 },
  { id: 'lina', name: 'Lina', sex: 'woman', age: 'child', bornYear: 0 },
] as const;

/** Six people, two huts and a lit fire: the camp a couple may grow into. */
export function createSettledColony(seed: number): Colony {
  return settled(createColony(seed));
}

export function createSettledGame(seed: number): Colony {
  return settled(createGame(seed));
}

function settled(colony: Colony): Colony {
  const template = colony.people[0]!;
  const people: Person[] = SETTLED_PEOPLE.map((person) => ({ ...template, ...person }));
  const homes: StructureInstance[] = [
    { id: 'hut:0', kind: 'hut', position: CAMP_POINTS.huts[0], yaw: 0.4, state: 'standing' },
    { id: 'hut:1', kind: 'hut', position: CAMP_POINTS.huts[1], yaw: -0.5, state: 'standing' },
    { id: 'campfire:0', kind: 'campfire', position: CAMP_POINTS.fire, yaw: 0, state: 'standing', lit: true },
  ];
  return {
    ...colony,
    people,
    structures: [...homes, ...colony.structures],
    structureSerials: { hut: 1, campfire: 0 },
  };
}

/** Where the six people of the settled camp stand when a test needs walkers. */
export const SETTLED_SPOTS = [
  { x: 1.1, z: 1.0 },
  { x: -1.7, z: 0.95 },
  { x: 2.05, z: 1.15 },
  { x: -2.7, z: 0.45 },
  { x: 1.6, z: -1.1 },
  { x: 1.75, z: -1.55 },
] as const;
