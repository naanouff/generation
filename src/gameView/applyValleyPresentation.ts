import { TransformComponent, type World } from '@naanouff/w3dts-core';
import type { SceneNode } from '@naanouff/w3dts-core';
import type { ColonyView } from './colonyView';
import { fireRallyPoint, jobPostPoint } from './jobPosts';
import { hutDoorPoint, nightStay } from './hutStay';
import type { InhabitantDrive } from '../mocup/navRuntime';
import { CAMP } from '../mocup/layout';
import { characterScaleForModel } from '../mocup/blockout/inhabitantModels';
import { sampleValleyHeight, type ValleyHeightfield } from '../mocup/blockout/valleyHeight';

export type ValleyPresentationHandles = {
  world: World;
  field: ValleyHeightfield;
  inhabitantEntities: readonly number[];
  huts: ReadonlyArray<{ node: SceneNode; scale: number }>;
  wood: { node: SceneNode; scale: number };
  food: { node: SceneNode; scale: number };
  dryer: { node: SceneNode; scale: number };
  ghost: {
    setSite: (
      site: ColonyView['site'],
      hut: { node: SceneNode; scale: number } | undefined,
      dryer: { node: SceneNode; scale: number }
    ) => void;
  };
  indoor: Map<string, boolean>;
};

export function applyValleyPresentation(
  handles: ValleyPresentationHandles,
  view: ColonyView
): { drives: Map<number, InhabitantDrive>; visible: boolean[] } {
  const hutBuilding = view.site?.kind === 'hut';
  const dryerBuilding = view.site?.kind === 'dryer';
  if (!hutBuilding) setShown(handles.world, handles.huts[2], view.hutCount >= 3);
  if (!dryerBuilding) setShown(handles.world, handles.dryer, view.dryerBuilt);
  scaleProp(handles.world, handles.wood, view.woodScale);
  scaleProp(handles.world, handles.food, view.foodScale);
  handles.ghost.setSite(view.site, handles.huts[2], handles.dryer);

  const drives = new Map<number, InhabitantDrive>();
  const visible: boolean[] = [];
  view.people.forEach((person, index) => {
    const entity = handles.inhabitantEntities[index];
    if (entity === undefined) {
      visible.push(false);
      return;
    }
    const scale = characterScaleForModel(CAMP.inhabitants[index]!.body);
    if (!person.visible) {
      handles.indoor.delete(person.id);
      setEntityVisible(handles.world, entity, false, scale);
      drives.set(entity, { visible: false, destination: null, wander: false });
      visible.push(false);
      return;
    }

    const transform = handles.world.getComponent(entity, TransformComponent);
    const stay = nightStay({
      hour: view.hour,
      hutIndex: person.intent.kind === 'hut' ? person.intent.hutIndex : person.hutIndex,
      hutSlot: person.hutSlot,
      x: transform?.position[0] ?? 0,
      z: transform?.position[2] ?? 0,
      indoor: handles.indoor.get(person.id) ?? false,
    });
    if (person.intent.kind !== 'hut' && person.intent.kind !== 'fire') {
      handles.indoor.set(person.id, false);
    } else {
      handles.indoor.set(person.id, stay.indoor);
    }

    if (stay.emerge && transform) {
      transform.position[0] = stay.emerge.x;
      transform.position[2] = stay.emerge.z;
      transform.position[1] = sampleValleyHeight(handles.field, stay.emerge.x, stay.emerge.z);
      transform.updateLocalTransform();
    }

    const shown =
      person.intent.kind === 'hut' || (person.activity === 'sleep' && person.hutIndex !== null)
        ? stay.visible
        : true;
    setEntityVisible(handles.world, entity, shown, scale);
    visible.push(shown);
    if (!shown) {
      drives.set(entity, { visible: false, destination: null, wander: false });
      return;
    }
    if (person.intent.kind === 'wander') {
      drives.set(entity, { visible: true, destination: null, wander: true });
      return;
    }
    const point =
      person.intent.kind === 'hut'
        ? hutDoorPoint(person.intent.hutIndex, person.hutSlot)
        : person.intent.kind === 'fire'
          ? fireRallyPoint()
          : jobPostPoint(person.intent.job);
    drives.set(entity, {
      visible: true,
      destination: [point.x, sampleValleyHeight(handles.field, point.x, point.z), point.z],
      wander: false,
    });
  });
  return { drives, visible };
}

function setShown(
  world: World,
  prop: { node: SceneNode; scale: number } | undefined,
  visible: boolean
): void {
  if (!prop) return;
  scaleProp(world, prop, visible ? 1 : 0);
}

function scaleProp(
  world: World,
  prop: { node: SceneNode; scale: number },
  factor: number
): void {
  const transform = world.getComponent(prop.node.entityId, TransformComponent);
  if (!transform) return;
  const scale = prop.scale * factor;
  transform.scale[0] = scale;
  transform.scale[1] = scale;
  transform.scale[2] = scale;
  transform.updateLocalTransform();
}

function setEntityVisible(world: World, entity: number, visible: boolean, scale: number): void {
  const transform = world.getComponent(entity, TransformComponent);
  if (!transform) return;
  const next = visible ? scale : 0;
  transform.scale[0] = next;
  transform.scale[1] = next;
  transform.scale[2] = next;
  transform.updateLocalTransform();
}
