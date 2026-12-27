import { TransformComponent, type World } from '@naanouff/w3dts-core';
import type { SceneNode } from '@naanouff/w3dts-core';
import type { ColonyView } from './colonyView';
import { dryerSitePoint, fireRallyPoint, hutSitePoint, jobPostPoint } from './jobPosts';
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
  site: { setProgress: (progress: number | null) => void; moveTo: (x: number, z: number) => void };
};

export function applyValleyPresentation(
  handles: ValleyPresentationHandles,
  view: ColonyView
): Map<number, InhabitantDrive> {
  setShown(handles.world, handles.huts[2], view.hutCount >= 3);
  setShown(handles.world, handles.dryer, view.dryerBuilt);
  scaleProp(handles.world, handles.wood, view.woodScale);
  scaleProp(handles.world, handles.food, view.foodScale);

  if (view.site) {
    const point = view.site.kind === 'hut' ? hutSitePoint() : dryerSitePoint();
    handles.site.moveTo(point.x, point.z);
    handles.site.setProgress(view.site.progress);
  } else {
    handles.site.setProgress(null);
  }

  const drives = new Map<number, InhabitantDrive>();
  view.people.forEach((person, index) => {
    const entity = handles.inhabitantEntities[index];
    if (entity === undefined) return;
    setEntityVisible(
      handles.world,
      entity,
      person.visible,
      characterScaleForModel(CAMP.inhabitants[index]!.body)
    );
    if (!person.visible) {
      drives.set(entity, { visible: false, destination: null, wander: false });
      return;
    }
    if (person.intent.kind === 'wander') {
      drives.set(entity, { visible: true, destination: null, wander: true });
      return;
    }
    const point = person.intent.kind === 'fire' ? fireRallyPoint() : jobPostPoint(person.intent.job);
    drives.set(entity, {
      visible: true,
      destination: [point.x, sampleValleyHeight(handles.field, point.x, point.z), point.z],
      wander: false,
    });
  });
  return drives;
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
