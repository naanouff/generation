import {
  TransformComponent,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';
import { avatarOf } from '../../avatar/avatar';
import { buildOf, hairdoOf, hideOf } from '../../avatar/build';
import { bodyForms } from '../../avatar/stage/bodyForms';
import type { Person } from '../../game/colony';
import { sleepSpot } from '../../gameView/hutStay';
import { bodyOf } from '../../gameView/inhabitantBody';
import { CAMP, type InhabitantBody } from '../layout';
import { attachInhabitantAgents } from '../navRuntime';
import { dyeCloths, wearAvatar } from './avatarBody';
import { InhabitantIkComponent } from './inhabitantIk';
import { openCharacterCrowd } from './inhabitantModels';
import { wearBuild, wearHairdo } from './inhabitantOutfit';
import { showInhabitantTool } from './inhabitantTools';
import type { ValleyHeightfield } from './valleyHeight';

type Place = { x: number; z: number; yaw: number };
/** Rend `undefined` tant que le corps n’est pas chargé : il se redemande à l’image suivante. */
type SpawnBody = (body: InhabitantBody, place: Place) => number | undefined;
type Held = { body: InhabitantBody; entity: number };

/** `entities` suit l’ordre des habitants ; un mort n’a plus de corps. */
export type InhabitantBodies = {
  readonly entities: Array<number | undefined>;
  readonly held: Map<string, Held>;
  readonly resting: Held[];
  readonly spawn: SpawnBody;
  /** Charge un corps avant qu’on en ait besoin. */
  readonly prepare: (body: InhabitantBody) => Promise<void>;
  /** La partie dont viennent les avatars portés : une autre partie en tire d’autres. */
  seed: number | null;
};

export async function buildInhabitants(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield,
  /** Les corps à avoir dès la première image. Les autres se chargent quand on les demande. */
  first: readonly InhabitantBody[]
): Promise<InhabitantBodies> {
  const crowd = await openCharacterCrowd(scene, world, resourceManager, device, field, { forms: bodyForms, tailored: true });
  for (const body of first) await crowd.prepare(body);
  return createInhabitantBodies((body, place) => {
    if (!crowd.ready(body)) {
      crowd.prepare(body).catch(() => undefined);
      return undefined;
    }
    const entity = crowd.spawn(body, place);
    attachInhabitantAgents(world, [entity]);
    return entity;
  }, crowd.prepare);
}

export function createInhabitantBodies(spawn: SpawnBody, prepare: InhabitantBodies['prepare'] = async () => undefined): InhabitantBodies {
  return { entities: [], held: new Map(), resting: [], spawn, prepare, seed: null };
}

/** `startOf` place un nouveau venu ailleurs qu’au feu. Chacun porte le corps de son âge. Qui grandit en change sur place, qui meurt rend le sien. */
export function syncInhabitantBodies(world: World, bodies: InhabitantBodies, people: readonly Person[], seed: number, startOf?: (id: string) => { x: number; z: number } | undefined): void {
  const renewed = bodies.seed !== seed;
  bodies.seed = seed;
  const living = new Set(people.filter((person) => person.alive).map((person) => person.id));
  for (const [id, held] of bodies.held) {
    if (living.has(id)) continue;
    bodies.held.delete(id);
    putAway(world, bodies, held);
  }
  bodies.entities.length = people.length;
  people.forEach((person, index) => {
    const before = bodies.held.get(person.id)?.entity;
    const entity = person.alive ? bodyFor(world, bodies, person, index, startOf?.(person.id)) : undefined;
    bodies.entities[index] = entity;
    if (entity === undefined || (!renewed && entity === before)) return;
    const hairdo = hairdoOf(person, seed);
    wearAvatar(world, entity, avatarOf(person, people, seed), hairdo.stubble);
    wearHairdo(world, entity, hairdo);
    wearBuild(world, entity, buildOf(person, people, seed));
    dyeCloths(world, entity, hideOf(person, seed));
  });
}

/** Les corps que personne ne porte : ils restent cachés et immobiles. */
export function restingBodies(bodies: InhabitantBodies): number[] {
  return bodies.resting.map(({ entity }) => entity);
}

function bodyFor(world: World, bodies: InhabitantBodies, person: Person, index: number, start?: { x: number; z: number }): number | undefined {
  const body = bodyOf(person);
  const held = bodies.held.get(person.id);
  if (held?.body === body) return held.entity;
  const from = held ?? (person.parents ? bodies.held.get(person.parents.mother) : undefined);
  const place = start ? { ...start, yaw: 0 } : startPlace(index);
  const waiting = bodies.resting.findIndex((entry) => entry.body === body);
  const entity = waiting >= 0 ? bodies.resting.splice(waiting, 1)[0]!.entity : bodies.spawn(body, place);
  // Son nouveau corps arrive encore : il garde l’ancien en attendant.
  if (entity === undefined) return held?.entity;
  if (from) standWhere(world, entity, from.entity);
  else if (waiting >= 0) standAt(world, entity, place);
  bodies.held.set(person.id, { body, entity });
  if (held) putAway(world, bodies, held);
  return entity;
}

function startPlace(index: number): Place {
  return CAMP.inhabitants[index] ?? { ...sleepSpot(CAMP.fire.x, CAMP.fire.z, index), yaw: 0 };
}

function standWhere(world: World, entity: number, other: number): void {
  const transform = world.getComponent(entity, TransformComponent);
  const model = world.getComponent(other, TransformComponent);
  if (!transform || !model) return;
  vec3.copy(transform.position, model.position);
  quat.copy(transform.rotation, model.rotation);
  transform.updateLocalTransform();
}

function standAt(world: World, entity: number, place: Place): void {
  const transform = world.getComponent(entity, TransformComponent);
  if (!transform) return;
  transform.position[0] = place.x;
  transform.position[2] = place.z;
  transform.updateLocalTransform();
}

function putAway(world: World, bodies: InhabitantBodies, held: Held): void {
  bodies.resting.push(held);
  const ik = world.getComponent(held.entity, InhabitantIkComponent);
  if (ik) showInhabitantTool(world, ik, null);
  const transform = world.getComponent(held.entity, TransformComponent);
  if (!transform) return;
  vec3.set(transform.scale, 0, 0, 0);
  transform.updateLocalTransform();
}
