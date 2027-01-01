import { TransformComponent, type World } from '@naanouff/w3dts-core';
import type { ColonyView, PersonIntent } from './colonyView';
import type { GroundPoint } from './jobPosts';
import { nightStay, sleepSpot } from './hutStay';
import { campWorkSpot } from '../mocup/blockout/valleyNavMesh';
import type { InhabitantDrive } from '../mocup/navRuntime';
import { characterSize } from '../mocup/blockout/inhabitantModels';
import { sampleValleyHeight, type ValleyHeightfield } from '../mocup/blockout/valleyHeight';
import { fisherSpot, waterFacing } from './fisherStance';
import { archerFacing, hunterSpot } from './hunterStance';
import { AIM_CLIP, FISH_CLIP, workClipFor } from './inhabitantClip';
import { InhabitantIkComponent } from '../mocup/blockout/inhabitantIk';
import { wearOutfit } from '../mocup/blockout/inhabitantOutfit';
import { carryTravelLoad } from '../mocup/blockout/travelLoads';
import { showInhabitantTool, toolFor } from '../mocup/blockout/inhabitantTools';

/** À cette distance du bord, on ne le voit plus. */
const EDGE_REACH = 1.5;

export type ValleyPresentationHandles = {
  world: World;
  field: ValleyHeightfield;
  inhabitantEntities: readonly (number | undefined)[];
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
  handles.ghost.setSites(view.sites);
  handles.ghost.setDraft(handles.draft ?? null, handles.field);

  const drives = new Map<number, InhabitantDrive>();
  const visible: boolean[] = [];
  const takenSpots = new Map<string, number>();
  view.people.forEach((person, index) => {
    const entity = handles.inhabitantEntities[index];
    if (entity === undefined) {
      handles.indoor.delete(person.id);
      visible.push(false);
      return;
    }
    const scale = characterSize(handles.world, entity, person.body);
    if (!person.visible || reachedTheEdge(handles.world, entity, person.intent)) {
      handles.indoor.delete(person.id);
      setEntityVisible(handles.world, entity, false, scale);
      drives.set(entity, hiddenDrive(person));
      showDriveTool(handles.world, entity, hiddenDrive(person), view.polishedTools);
      visible.push(false);
      return;
    }

    const transform = handles.world.getComponent(entity, TransformComponent);
    const homeIndex = person.intent.kind === 'hut' ? person.intent.hutIndex : person.hutIndex;
    const home = homeIndex !== null ? view.homes[homeIndex] : undefined;
    const stay = nightStay({
      hour: view.hour,
      sheltered: view.huddled,
      hutIndex: homeIndex,
      hutSlot: person.hutSlot,
      x: transform?.position[0] ?? 0,
      z: transform?.position[2] ?? 0,
      indoor: handles.indoor.get(person.id) ?? false,
      home,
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
    wearOutfit(handles.world, entity, person.dress);
    carryTravelLoad(handles.world, entity, person.loaded);
    visible.push(shown);
    if (!shown) {
      const hidden = hiddenDrive(person);
      drives.set(entity, hidden);
      showDriveTool(handles.world, entity, hidden, view.polishedTools);
      return;
    }
    if (person.intent.kind === 'wander') {
      const drive = liveDrive(handles, person, null, true);
      drives.set(entity, drive);
      showDriveTool(handles.world, entity, drive, view.polishedTools);
      return;
    }
    const place = stay.destination ? null : workPlace(handles, view, person.intent);
    const point = stay.destination ?? nextSpot(takenSpots, place!, spotRuleFor(person));
    const drive = liveDrive(
      handles,
      person,
      [point.x, sampleValleyHeight(handles.field, point.x, point.z), point.z],
      false
    );
    drive.crossing = stay.crossing;
    // Sa couche est dans la hutte : devant la porte, on ne se couche pas, on entre.
    if (stay.destination) drive.workClip = null;
    if (place) drive.lookAt = facingFor(drive.workClip, point, place);
    drives.set(entity, drive);
    showDriveTool(handles.world, entity, drive, view.polishedTools);
  });
  return { drives, visible };
}

/** Au bout du chemin, qui s’en va sort de la vallée. */
function reachedTheEdge(world: World, entity: number, intent: PersonIntent): boolean {
  if (intent.kind !== 'road' || !intent.leaving) return false;
  const at = world.getComponent(entity, TransformComponent)?.position;
  return at !== undefined && Math.hypot(at[0] - intent.place.x, at[2] - intent.place.z) < EDGE_REACH;
}

function showDriveTool(world: World, entity: number, drive: InhabitantDrive, polished: boolean): void {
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
      polished,
    })
  );
}

function hiddenDrive(
  person: ColonyView['people'][number]
): InhabitantDrive {
  return {
    visible: false,
    destination: null,
    wander: false,
    workClip: null,
    health: person.health,
    body: person.body,
    job: person.job,
    activity: person.activity,
  };
}

function liveDrive(
  handles: ValleyPresentationHandles,
  person: ColonyView['people'][number],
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
    body: person.body,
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
  if (intent.kind === 'post' || intent.kind === 'prey' || intent.kind === 'road') return intent.place;
  return view.rally;
}

function facingFor(workClip: string | null | undefined, spot: GroundPoint, place: GroundPoint): GroundPoint {
  if (workClip === AIM_CLIP) return archerFacing(spot, place);
  return workClip === FISH_CLIP ? waterFacing(spot) : place;
}

function spotRuleFor(person: ColonyView['people'][number]): typeof campWorkSpot {
  if (person.activity === 'sleep' || person.activity === 'ill') return sleepSpot;
  if (person.activity === 'fishing') return fisherSpot;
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

function setEntityVisible(world: World, entity: number, visible: boolean, scale: number): void {
  const transform = world.getComponent(entity, TransformComponent);
  if (!transform) return;
  const next = visible ? scale : 0;
  transform.scale[0] = next;
  transform.scale[1] = next;
  transform.scale[2] = next;
  transform.updateLocalTransform();
}
