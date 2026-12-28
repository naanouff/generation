import { TransformComponent, type World } from '@naanouff/w3dts-core';
import type { SceneNode } from '@naanouff/w3dts-core';
import type { ColonyView } from './colonyView';
import type { GroundPoint } from './jobPosts';
import { hutDoorFromHome, hutDoorPoint, nightStay, sleepSpot } from './hutStay';
import { campWorkSpot } from '../mocup/blockout/valleyNavMesh';
import type { InhabitantDrive } from '../mocup/navRuntime';
import { CAMP } from '../mocup/layout';
import { characterScaleForModel } from '../mocup/blockout/inhabitantModels';
import { sampleValleyHeight, type ValleyHeightfield } from '../mocup/blockout/valleyHeight';
import { archerFacing, hunterSpot } from './hunterStance';
import { AIM_CLIP, workClipFor } from './inhabitantClip';
import { InhabitantIkComponent } from '../mocup/blockout/inhabitantIk';
import { showInhabitantTool, toolFor } from '../mocup/blockout/inhabitantTools';

export type ValleyPresentationHandles = {
  world: World;
  field: ValleyHeightfield;
  inhabitantEntities: readonly number[];
  wood: { node: SceneNode; scale: number };
  food: { node: SceneNode; scale: number };
  ghost: {
    setSites: (sites: ColonyView['sites']) => void;
    setDraft: (
      draft: { kind: string; x: number; z: number; yaw: number; valid: boolean } | null,
      field: ValleyHeightfield
    ) => void;
  };
  indoor: Map<string, boolean>;
  nodePoint?: (id: string) => { x: number; z: number } | null;
  nodeKind?: (id: string) => string | null;
  draft?: { kind: string; x: number; z: number; yaw: number; valid: boolean } | null;
};

export function applyValleyPresentation(
  handles: ValleyPresentationHandles,
  view: ColonyView
): { drives: Map<number, InhabitantDrive>; visible: boolean[] } {
  scaleProp(handles.world, handles.wood, view.woodScale);
  scaleProp(handles.world, handles.food, view.foodScale);
  handles.ghost.setSites(view.sites);
  handles.ghost.setDraft(handles.draft ?? null, handles.field);

  const drives = new Map<number, InhabitantDrive>();
  const visible: boolean[] = [];
  const takenSpots = new Map<string, number>();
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
      drives.set(entity, hiddenDrive(person, index));
      showDriveTool(handles.world, entity, hiddenDrive(person, index));
      visible.push(false);
      return;
    }

    const transform = handles.world.getComponent(entity, TransformComponent);
    const homeIndex = person.intent.kind === 'hut' ? person.intent.hutIndex : person.hutIndex;
    const home = homeIndex !== null ? view.homes[homeIndex] : undefined;
    const stay = nightStay({
      hour: view.hour,
      hutIndex: homeIndex,
      hutSlot: person.hutSlot,
      x: transform?.position[0] ?? 0,
      z: transform?.position[2] ?? 0,
      indoor: handles.indoor.get(person.id) ?? false,
      door: home ? hutDoorFromHome(home, person.hutSlot, homeIndex ?? 0) : undefined,
      gate: home ? hutDoorFromHome(home, 0, homeIndex ?? 0) : undefined,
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
      const hidden = hiddenDrive(person, index);
      drives.set(entity, hidden);
      showDriveTool(handles.world, entity, hidden);
      return;
    }
    if (person.intent.kind === 'wander') {
      const drive = liveDrive(handles, person, index, null, true);
      drives.set(entity, drive);
      showDriveTool(handles.world, entity, drive);
      return;
    }
    const place = person.intent.kind === 'hut' ? null : workPlace(handles, view, person.intent);
    const point = place
      ? nextSpot(takenSpots, place, spotRuleFor(person))
      : home
        ? hutDoorFromHome(home, person.hutSlot, homeIndex ?? 0)
        : hutDoorPoint(homeIndex ?? 0, person.hutSlot);
    const drive = liveDrive(
      handles,
      person,
      index,
      [point.x, sampleValleyHeight(handles.field, point.x, point.z), point.z],
      false
    );
    if (place) drive.lookAt = drive.workClip === AIM_CLIP ? archerFacing(point, place) : place;
    drives.set(entity, drive);
    showDriveTool(handles.world, entity, drive);
  });
  return { drives, visible };
}

function showDriveTool(world: World, entity: number, drive: InhabitantDrive): void {
  const ik = world.getComponent(entity, InhabitantIkComponent);
  if (!ik) return;
  showInhabitantTool(
    world,
    ik,
    toolFor({
      job: drive.job ?? null,
      body: drive.body ?? 'corps-h-adulte',
      activity: drive.activity ?? 'idle',
      visible: drive.visible,
    })
  );
}

function hiddenDrive(
  person: ColonyView['people'][number],
  index: number
): InhabitantDrive {
  return {
    visible: false,
    destination: null,
    wander: false,
    workClip: null,
    health: person.health,
    body: CAMP.inhabitants[index]?.body,
    job: person.job,
    activity: person.activity,
  };
}

function liveDrive(
  handles: ValleyPresentationHandles,
  person: ColonyView['people'][number],
  index: number,
  destination: [number, number, number] | null,
  wander: boolean
): InhabitantDrive {
  const nodeKind =
    person.intent.kind === 'node' ? handles.nodeKind?.(person.intent.id) ?? null : null;
  return {
    visible: true,
    destination,
    wander,
    workClip: workClipFor({
      activity: person.activity,
      nodeKind,
      aiming: person.intent.kind === 'prey' && person.intent.aiming,
      onSite: person.intent.kind === 'site',
    }),
    health: person.health,
    body: CAMP.inhabitants[index]?.body,
    job: person.job,
    activity: person.activity,
  };
}

function workPlace(
  handles: ValleyPresentationHandles,
  view: ColonyView,
  intent: ColonyView['people'][number]['intent']
): GroundPoint {
  if (intent.kind === 'node') return handles.nodePoint?.(intent.id) ?? view.rally;
  if (intent.kind === 'site' && view.site) return { x: view.site.x, z: view.site.z };
  if (intent.kind === 'post' || intent.kind === 'prey') return intent.place;
  return view.rally;
}

function spotRuleFor(person: ColonyView['people'][number]): typeof campWorkSpot {
  if (person.activity === 'sleep') return sleepSpot;
  return person.intent.kind === 'prey' ? hunterSpot : campWorkSpot;
}

function nextSpot(
  taken: Map<string, number>,
  place: GroundPoint,
  spotAt: (x: number, z: number, slot: number) => GroundPoint
): GroundPoint {
  const key = `${place.x},${place.z}`;
  const slot = taken.get(key) ?? 0;
  taken.set(key, slot + 1);
  return spotAt(place.x, place.z, slot);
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
